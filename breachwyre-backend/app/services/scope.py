"""Target ownership & pentest scope attestation validation guardrails."""

import ipaddress
import json
import re
from datetime import datetime, timezone
from typing import List, Tuple
from urllib.parse import urlparse

from fastapi import HTTPException

from app.core.security import normalize_role
from app.models.database import ScopeAttestation, User, utc_now

HOSTNAME_RE = re.compile(
    r"^(?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$",
    re.IGNORECASE,
)


def _normalize_host(raw: str) -> str:
    val = (raw or "").strip().lower()
    if "://" in val:
        parsed = urlparse(val)
        val = (parsed.hostname or "").lower()
    else:
        val = val.split("/")[0].split(":")[0].strip().lower()
    return val.rstrip(".")


def validate_allowlists(domains: List[str], ips: List[str]) -> Tuple[List[str], List[str]]:
    """Validate and normalize allowlisted domains and IPv4/CIDR entries."""
    clean_domains: List[str] = []
    for d in domains:
        host = _normalize_host(d)
        if not host:
            continue
        if not HOSTNAME_RE.match(host):
            raise HTTPException(status_code=400, detail=f"Invalid allowlisted domain/host: {d}")
        if host not in clean_domains:
            clean_domains.append(host)

    clean_ips: List[str] = []
    for raw_ip in ips:
        candidate = (raw_ip or "").strip()
        if not candidate:
            continue
        try:
            net = ipaddress.ip_network(candidate, strict=False)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=f"Invalid allowlisted IP/CIDR: {raw_ip}") from exc
        if net.is_loopback or net.is_link_local or net.is_multicast:
            raise HTTPException(
                status_code=400,
                detail=f"Loopback, link-local, or metadata IP ranges are not permitted: {raw_ip}",
            )
        norm = str(net)
        if norm not in clean_ips:
            clean_ips.append(norm)

    if not clean_domains and not clean_ips:
        raise HTTPException(
            status_code=400,
            detail="Scope attestation must specify at least one valid allowlisted domain or IP/CIDR.",
        )
    return clean_domains, clean_ips


def _target_matches_domain(target_host: str, pattern: str) -> bool:
    if pattern.startswith("*."):
        suffix = pattern[2:]
        return target_host == suffix or target_host.endswith("." + suffix)
    return target_host == pattern


def is_target_in_allowlist(target_scope: str, allowed_domains: List[str], allowed_ips: List[str]) -> bool:
    """Verify the case target_scope resolves syntactically inside the attested allowlist."""
    host = _normalize_host(target_scope)
    if not host:
        return False

    try:
        addr = ipaddress.ip_address(host)
        for cidr in allowed_ips:
            try:
                if addr in ipaddress.ip_network(cidr, strict=False):
                    return True
            except ValueError:
                continue
        return False
    except ValueError:
        pass

    try:
        target_net = ipaddress.ip_network(target_scope.strip(), strict=False)
        for cidr in allowed_ips:
            try:
                if target_net.subnet_of(ipaddress.ip_network(cidr, strict=False)):  # type: ignore[arg-type]
                    return True
            except (ValueError, TypeError):
                continue
        return False
    except ValueError:
        pass

    return any(_target_matches_domain(host, pat.lower()) for pat in allowed_domains)


def normalize_utc_naive(dt: datetime) -> datetime:
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def assert_scope_authorized(
    scope: ScopeAttestation | None,
    actor: User,
    target_scope: str,
    require_owner: bool = True,
) -> None:
    """Enforce ownership attestation, operator approval, non-revocation, expiry, and allowlist."""
    if not scope:
        raise HTTPException(
            status_code=403,
            detail="A valid target ownership/scope attestation is required before creating or starting a case.",
        )

    role = normalize_role(actor.role)
    if require_owner and role != "admin" and scope.owner_user_id != actor.id:
        raise HTTPException(status_code=403, detail="Not authorized to use another user's scope attestation.")

    if not scope.attested_by_requester:
        raise HTTPException(status_code=403, detail="Requester ownership attestation was not confirmed.")

    if scope.revoked:
        raise HTTPException(status_code=403, detail="Scope attestation has been revoked.")

    if not scope.operator_approved:
        raise HTTPException(
            status_code=403,
            detail="Scope attestation requires explicit operator (admin) approval before use.",
        )

    now = utc_now()
    if normalize_utc_naive(scope.expires_at) <= now:
        raise HTTPException(
            status_code=403,
            detail="Scope attestation has expired. Renew and obtain operator approval before proceeding.",
        )

    domains = json.loads(scope.allowed_domains or "[]")
    ips = json.loads(scope.allowed_ips or "[]")
    if not is_target_in_allowlist(target_scope, domains, ips):
        raise HTTPException(
            status_code=403,
            detail=f"Target '{target_scope}' is outside the approved scope allowlist.",
        )
