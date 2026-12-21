"""Hardened CISA KEV threat-intel ingestion worker with retry/backoff, schema validation,
idempotent upserts, and stale-cache fallback.
"""

import logging
import random
import threading
import time
from datetime import timedelta
from typing import Any, Callable, Dict, List, Optional, Tuple

import requests
from pydantic import BaseModel, Field, ValidationError, field_validator
from sqlalchemy.orm import Session

from app.core import config as app_config
from app.models.database import ThreatAdvisory, ThreatFeedState, utc_now
from app.services.awareness import enrich_cve_plain_language

logger = logging.getLogger("breachwyre.threat_intel")

_CACHE_LOCK = threading.Lock()
_MEMORY_CACHE: Dict[str, Any] = {"data": [], "timestamp": 0.0, "source": "uninitialized"}

STATIC_BOOTSTRAP_FALLBACK = [
    ("CVE-2024-3094", "XZ Utils Malicious Backdoor Execution", "2024-03-29"),
    ("CVE-2024-3400", "Palo Alto PAN-OS Command Injection", "2024-04-12"),
    ("CVE-2023-46805", "Ivanti Connect Secure Authentication Bypass", "2024-01-10"),
    ("CVE-2023-4966", "Citrix NetScaler ADC Buffer Overflow", "2023-10-18"),
]


class CisaKevEntry(BaseModel):
    cveID: str = Field(..., pattern=r"^CVE-\d{4}-\d{4,}$")
    vulnerabilityName: str = Field(..., min_length=1, max_length=300)
    vendorProject: Optional[str] = Field(None, max_length=160)
    product: Optional[str] = Field(None, max_length=160)
    dateAdded: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    dueDate: Optional[str] = Field(None, max_length=20)
    shortDescription: Optional[str] = Field(None, max_length=4000)
    requiredAction: Optional[str] = Field(None, max_length=2000)

    @field_validator("vulnerabilityName", mode="before")
    @classmethod
    def _strip_name(cls, v: Any) -> str:
        return str(v or "").strip()


class CisaKevCatalog(BaseModel):
    catalogVersion: Optional[str] = None
    vulnerabilities: List[Dict[str, Any]] = Field(..., min_length=1)


def reset_memory_cache() -> None:
    with _CACHE_LOCK:
        _MEMORY_CACHE["data"] = []
        _MEMORY_CACHE["timestamp"] = 0.0
        _MEMORY_CACHE["source"] = "uninitialized"


def fetch_cisa_kev_with_retry(
    url: Optional[str] = None,
    *,
    timeout: float = 6.0,
    max_attempts: int = 3,
    backoff_base: float = 0.5,
    sleeper: Callable[[float], None] = time.sleep,
    fetcher: Optional[Callable[..., Any]] = None,
) -> CisaKevCatalog:
    """Fetch and validate top-level CISA KEV catalog with bounded exponential backoff."""
    target_url = url or app_config.CISA_KEV_URL
    http_get = fetcher or requests.get
    headers = {"User-Agent": "Breachwyre-Security-Platform/2.2"}
    last_exc: Exception | None = None

    for attempt in range(max_attempts):
        try:
            resp = http_get(target_url, headers=headers, timeout=timeout)
            if resp.status_code == 200:
                payload = resp.json()
                return CisaKevCatalog.model_validate(payload)
            if resp.status_code not in (429, 500, 502, 503, 504):
                raise RuntimeError(f"CISA feed returned unexpected HTTP {resp.status_code}")
            last_exc = RuntimeError(f"Transient HTTP {resp.status_code} from CISA feed")
        except (requests.RequestException, ValueError, ValidationError, RuntimeError) as exc:
            last_exc = exc

        if attempt < max_attempts - 1 and backoff_base > 0:
            delay = backoff_base * (2**attempt) + random.uniform(0.0, backoff_base * 0.25)
            sleeper(delay)

    raise RuntimeError(f"CISA KEV ingestion failed after {max_attempts} attempt(s): {last_exc}")


def ingest_cisa_kev(
    db: Session,
    *,
    url: Optional[str] = None,
    max_items: int = 25,
    max_attempts: int = 3,
    backoff_base: float = 0.5,
    sleeper: Callable[[float], None] = time.sleep,
    fetcher: Optional[Callable[..., Any]] = None,
) -> dict:
    """Ingest CISA KEV feed into DB using schema validation and idempotent upserts."""
    now = utc_now()
    state = db.query(ThreatFeedState).filter(ThreatFeedState.feed_name == "cisa_kev").first()
    if not state:
        state = ThreatFeedState(feed_name="cisa_kev", item_count=0)
        db.add(state)
        db.flush()

    state.last_attempt_at = now

    try:
        catalog = fetch_cisa_kev_with_retry(
            url,
            max_attempts=max_attempts,
            backoff_base=backoff_base,
            sleeper=sleeper,
            fetcher=fetcher,
        )
    except Exception as exc:
        state.last_error = str(exc)[:1000]
        db.commit()
        logger.warning("CISA KEV ingestion failed; stale cache remains active: %s", exc)
        return {"status": "failed", "error": str(exc), "upserted": 0, "skipped_invalid": 0}

    valid_entries: List[CisaKevEntry] = []
    skipped_invalid = 0
    for raw_item in catalog.vulnerabilities:
        try:
            valid_entries.append(CisaKevEntry.model_validate(raw_item))
        except ValidationError:
            skipped_invalid += 1

    valid_entries.sort(key=lambda item: item.dateAdded, reverse=True)
    selected = valid_entries[:max_items]

    # Preload existing advisories in one query for idempotent upsert without N+1 selects
    selected_ids = [e.cveID for e in selected]
    existing_map = {
        row.cve_id: row
        for row in db.query(ThreatAdvisory).filter(ThreatAdvisory.cve_id.in_(selected_ids)).all()
    }

    upserted = 0
    for entry in selected:
        enriched = enrich_cve_plain_language(entry.cveID, entry.vulnerabilityName, entry.dateAdded)
        existing = existing_map.get(entry.cveID)
        if existing:
            existing.vendor_project = entry.vendorProject
            existing.product = entry.product
            existing.vulnerability_name = entry.vulnerabilityName
            existing.date_added = entry.dateAdded
            existing.due_date = entry.dueDate
            existing.short_description = entry.shortDescription
            existing.required_action = entry.requiredAction
            existing.impact = enriched["impact"]
            existing.plain_advice = enriched["plain_advice"]
            existing.updated_at = now
        else:
            db.add(
                ThreatAdvisory(
                    cve_id=entry.cveID,
                    vendor_project=entry.vendorProject,
                    product=entry.product,
                    vulnerability_name=entry.vulnerabilityName,
                    date_added=entry.dateAdded,
                    due_date=entry.dueDate,
                    short_description=entry.shortDescription,
                    required_action=entry.requiredAction,
                    impact=enriched["impact"],
                    plain_advice=enriched["plain_advice"],
                    updated_at=now,
                )
            )
        upserted += 1

    state.catalog_version = catalog.catalogVersion
    state.last_success_at = now
    state.last_error = None
    state.item_count = db.query(ThreatAdvisory).count() + max(0, upserted - len(existing_map))
    db.commit()

    return {
        "status": "ok",
        "catalog_version": catalog.catalogVersion,
        "upserted": upserted,
        "skipped_invalid": skipped_invalid,
    }


def _serialize_advisory(row: ThreatAdvisory) -> dict:
    return {
        "cve": row.cve_id,
        "name": row.vulnerability_name,
        "date": row.date_added,
        "due_date": row.due_date,
        "vendor": row.vendor_project,
        "product": row.product,
        "impact": row.impact,
        "plain_advice": row.plain_advice,
    }


def get_threat_intel_feed(db: Session, limit: int = 8) -> Tuple[List[dict], str]:
    """Return fresh KEV advisories or gracefully degrade to stale DB cache on outage."""
    now_mono = time.monotonic()
    ttl = app_config.CISA_KEV_CACHE_TTL_SEC

    with _CACHE_LOCK:
        if _MEMORY_CACHE["data"] and (now_mono - _MEMORY_CACHE["timestamp"] < ttl):
            return _MEMORY_CACHE["data"][:limit], str(_MEMORY_CACHE["source"])

    state = db.query(ThreatFeedState).filter(ThreatFeedState.feed_name == "cisa_kev").first()
    db_fresh = bool(
        state
        and state.last_success_at
        and (utc_now() - state.last_success_at) < timedelta(seconds=ttl)
    )

    source = "live"
    if not db_fresh:
        res = ingest_cisa_kev(db)
        if res["status"] != "ok":
            source = "stale-cache"

    rows = (
        db.query(ThreatAdvisory)
        .order_by(ThreatAdvisory.date_added.desc(), ThreatAdvisory.id.asc())
        .limit(limit)
        .all()
    )
    if rows:
        serialized = [_serialize_advisory(r) for r in rows]
        with _CACHE_LOCK:
            _MEMORY_CACHE["data"] = serialized
            _MEMORY_CACHE["timestamp"] = now_mono
            _MEMORY_CACHE["source"] = source
        return serialized, source

    fallback = [enrich_cve_plain_language(cve, name, date) for cve, name, date in STATIC_BOOTSTRAP_FALLBACK[:limit]]
    return fallback, "bootstrap-fallback"
