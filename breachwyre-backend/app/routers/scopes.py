"""Target ownership & pentest scope attestation routes."""

import json
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.security import extract_bearer_token, get_current_user, normalize_role, require_roles
from app.models.database import ScopeAttestation, ServiceRequest, User, get_db, utc_now
from app.schemas.schemas import ScopeAttestationCreateRequest
from app.services.audit import record_audit_event
from app.services.scope import normalize_utc_naive, validate_allowlists

router = APIRouter(prefix="/api/scopes", tags=["Scope Attestations"])


def _serialize_scope(scope: ScopeAttestation) -> dict:
    now = utc_now()
    expires = normalize_utc_naive(scope.expires_at)
    return {
        "id": scope.id,
        "owner_user_id": scope.owner_user_id,
        "target_identifier": scope.target_identifier,
        "allowed_domains": json.loads(scope.allowed_domains or "[]"),
        "allowed_ips": json.loads(scope.allowed_ips or "[]"),
        "ownership_proof_note": scope.ownership_proof_note,
        "attested_by_requester": scope.attested_by_requester,
        "expires_at": expires.isoformat() + "Z",
        "is_expired": expires <= now,
        "operator_approved": scope.operator_approved,
        "approved_by_id": scope.approved_by_id,
        "approved_at": scope.approved_at.isoformat() + "Z" if scope.approved_at else None,
        "revoked": scope.revoked,
        "created_at": scope.created_at.isoformat() + "Z",
    }


@router.post("")
def create_scope_attestation(
    req: ScopeAttestationCreateRequest,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    require_roles(user, {"requester", "admin"}, "Only requesters or admins can submit scope attestations.")

    if not req.attested_by_requester:
        raise HTTPException(status_code=400, detail="Explicit ownership/authorization attestation is required.")

    expires_naive = normalize_utc_naive(req.expires_at)
    if expires_naive <= utc_now():
        raise HTTPException(status_code=400, detail="Scope attestation expiration timestamp must be in the future.")

    clean_domains, clean_ips = validate_allowlists(req.allowed_domains, req.allowed_ips)
    is_admin_creator = normalize_role(user.role) == "admin"

    scope = ScopeAttestation(
        owner_user_id=user.id,
        target_identifier=req.target_identifier.strip(),
        allowed_domains=json.dumps(clean_domains),
        allowed_ips=json.dumps(clean_ips),
        ownership_proof_note=req.ownership_proof_note.strip(),
        attested_by_requester=True,
        expires_at=expires_naive,
        operator_approved=is_admin_creator,
        approved_by_id=user.id if is_admin_creator else None,
        approved_at=utc_now() if is_admin_creator else None,
        revoked=False,
    )
    db.add(scope)
    db.flush()

    record_audit_event(
        db,
        action="scope.created_and_approved" if is_admin_creator else "scope.created",
        resource_type="scope_attestation",
        resource_id=scope.id,
        actor=user,
        request=request,
        details={
            "domains": clean_domains,
            "ips": clean_ips,
            "expires_at": expires_naive.isoformat(),
            "auto_approved": is_admin_creator,
        },
    )
    db.commit()
    db.refresh(scope)
    return _serialize_scope(scope)


@router.get("")
def list_scope_attestations(
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    role = normalize_role(user.role)

    if role in ("admin", "auditor"):
        scopes = db.query(ScopeAttestation).order_by(ScopeAttestation.created_at.desc()).all()
    elif role == "requester":
        scopes = (
            db.query(ScopeAttestation)
            .filter(ScopeAttestation.owner_user_id == user.id)
            .order_by(ScopeAttestation.created_at.desc())
            .all()
        )
    else:
        linked_ids = [
            row[0]
            for row in db.query(ServiceRequest.scope_attestation_id)
            .filter(ServiceRequest.specialist_id == user.id, ServiceRequest.scope_attestation_id.isnot(None))
            .distinct()
            .all()
        ]
        scopes = (
            db.query(ScopeAttestation)
            .filter(ScopeAttestation.id.in_(linked_ids))
            .order_by(ScopeAttestation.created_at.desc())
            .all()
            if linked_ids
            else []
        )
    return [_serialize_scope(s) for s in scopes]


@router.get("/{scope_id}")
def get_scope_attestation(
    scope_id: int,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    scope = db.query(ScopeAttestation).filter(ScopeAttestation.id == scope_id).first()
    if not scope:
        raise HTTPException(status_code=404, detail="Scope attestation not found.")

    role = normalize_role(user.role)
    allowed = role in ("admin", "auditor") or (role == "requester" and scope.owner_user_id == user.id)
    if not allowed and role == "responder":
        assigned = (
            db.query(ServiceRequest.id)
            .filter(ServiceRequest.specialist_id == user.id, ServiceRequest.scope_attestation_id == scope.id)
            .first()
        )
        allowed = assigned is not None

    if not allowed:
        raise HTTPException(status_code=403, detail="Not authorized to view this scope attestation.")
    return _serialize_scope(scope)


@router.post("/{scope_id}/approve")
def approve_scope_attestation(
    scope_id: int,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    require_roles(user, {"admin"}, "Operator (admin) approval is required.")

    scope = db.query(ScopeAttestation).filter(ScopeAttestation.id == scope_id).first()
    if not scope:
        raise HTTPException(status_code=404, detail="Scope attestation not found.")
    if scope.revoked:
        raise HTTPException(status_code=400, detail="Cannot approve a revoked scope attestation.")
    if normalize_utc_naive(scope.expires_at) <= utc_now():
        raise HTTPException(status_code=400, detail="Cannot approve an expired scope attestation.")

    scope.operator_approved = True
    scope.approved_by_id = user.id
    scope.approved_at = utc_now()

    record_audit_event(
        db,
        action="scope.approved",
        resource_type="scope_attestation",
        resource_id=scope.id,
        actor=user,
        request=request,
        details={"owner_user_id": scope.owner_user_id, "target": scope.target_identifier},
    )
    db.commit()
    db.refresh(scope)
    return _serialize_scope(scope)


@router.post("/{scope_id}/revoke")
def revoke_scope_attestation(
    scope_id: int,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    role = normalize_role(user.role)
    scope = db.query(ScopeAttestation).filter(ScopeAttestation.id == scope_id).first()
    if not scope:
        raise HTTPException(status_code=404, detail="Scope attestation not found.")

    if role != "admin" and not (role == "requester" and scope.owner_user_id == user.id):
        raise HTTPException(status_code=403, detail="Not authorized to revoke this scope attestation.")

    scope.revoked = True
    record_audit_event(
        db,
        action="scope.revoked",
        resource_type="scope_attestation",
        resource_id=scope.id,
        actor=user,
        request=request,
    )
    db.commit()
    db.refresh(scope)
    return _serialize_scope(scope)
