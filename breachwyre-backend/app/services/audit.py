"""Append-only security audit logging service with SHA-256 hash chaining."""

import hashlib
import json
from typing import Any, Dict, Optional

from fastapi import Request
from sqlalchemy.orm import Session

from app.core.rate_limit import get_client_ip
from app.core.security import normalize_role
from app.models.database import AuditLog, User, utc_now

GENESIS_HASH = "0" * 64


def _compute_entry_hash(
    prev_hash: str,
    actor_id: Optional[int],
    actor_role: Optional[str],
    action: str,
    resource_type: str,
    resource_id: Optional[str],
    ip_address: Optional[str],
    details: Optional[str],
    created_at_iso: str,
) -> str:
    payload = "|".join(
        [
            prev_hash,
            str(actor_id if actor_id is not None else "anon"),
            actor_role or "anon",
            action,
            resource_type,
            str(resource_id or ""),
            ip_address or "",
            details or "",
            created_at_iso,
        ]
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def record_audit_event(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: Optional[Any] = None,
    actor: Optional[User] = None,
    request: Optional[Request] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    details: Optional[Dict[str, Any] | str] = None,
    commit: bool = False,
) -> AuditLog:
    """Append an immutable audit log entry linked to the previous entry's SHA-256 hash.

    Limitation: Timestamps come from the server UTC clock (assumed NTP-synced) and
    the hash chain detects post-hoc row alteration or deletion in the database,
    not an attacker who already holds both DB DDL privileges and application code control.
    """
    resolved_ip = ip_address or (get_client_ip(request) if request is not None else "internal")
    raw_ua = user_agent or (request.headers.get("user-agent", "") if request is not None else "")
    resolved_ua = (raw_ua or "")[:250] or None

    if isinstance(details, dict):
        details_str = json.dumps(details, sort_keys=True, default=str)[:2000]
    elif details is not None:
        details_str = str(details)[:2000]
    else:
        details_str = None

    last = db.query(AuditLog).order_by(AuditLog.id.desc()).first()
    prev_hash = last.entry_hash if last else GENESIS_HASH
    ts = utc_now()
    actor_id = actor.id if actor else None
    actor_role = normalize_role(actor.role) if actor else None
    actor_email = actor.email if actor else None
    res_id_str = str(resource_id) if resource_id is not None else None

    entry_hash = _compute_entry_hash(
        prev_hash=prev_hash,
        actor_id=actor_id,
        actor_role=actor_role,
        action=action,
        resource_type=resource_type,
        resource_id=res_id_str,
        ip_address=resolved_ip,
        details=details_str,
        created_at_iso=ts.isoformat(),
    )

    row = AuditLog(
        actor_id=actor_id,
        actor_role=actor_role,
        actor_email=actor_email,
        action=action,
        resource_type=resource_type,
        resource_id=res_id_str,
        ip_address=resolved_ip,
        user_agent=resolved_ua,
        details=details_str,
        prev_hash=prev_hash,
        entry_hash=entry_hash,
        created_at=ts,
    )
    db.add(row)
    if commit:
        db.commit()
        db.refresh(row)
    else:
        db.flush()
    return row


def verify_audit_chain(db: Session) -> dict:
    """Recompute the full SHA-256 chain across audit_logs to detect tampering or gaps."""
    rows = db.query(AuditLog).order_by(AuditLog.id.asc()).all()
    expected_prev = GENESIS_HASH
    for row in rows:
        if row.prev_hash != expected_prev:
            return {"valid": False, "checked": len(rows), "broken_at_id": row.id, "reason": "prev_hash mismatch"}
        recomputed = _compute_entry_hash(
            prev_hash=row.prev_hash,
            actor_id=row.actor_id,
            actor_role=row.actor_role,
            action=row.action,
            resource_type=row.resource_type,
            resource_id=row.resource_id,
            ip_address=row.ip_address,
            details=row.details,
            created_at_iso=row.created_at.isoformat(),
        )
        if row.entry_hash != recomputed:
            return {"valid": False, "checked": len(rows), "broken_at_id": row.id, "reason": "entry_hash mismatch"}
        expected_prev = row.entry_hash
    return {"valid": True, "checked": len(rows), "head_hash": expected_prev}
