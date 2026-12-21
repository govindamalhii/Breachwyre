"""Team roster, admin management, and read-only auditor oversight routes."""

import base64
from fastapi import APIRouter, Depends, File, Header, HTTPException, Request, UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.security import (
    extract_bearer_token,
    format_upload_ref,
    get_current_user,
    hash_password,
    normalize_role,
    require_roles,
)
from app.models.database import ActivityLog, AuditLog, Finding, ServiceRequest, User, get_db
from app.schemas.schemas import TeamMemberCreateRequest, TeamMemberUpdateRequest
from app.services.audit import record_audit_event, verify_audit_chain

router = APIRouter(prefix="/api", tags=["Team, Admin & Audit"])


def _require_admin_or_auditor(authorization: str, db: Session) -> User:
    user = get_current_user(extract_bearer_token(authorization), db)
    require_roles(user, {"admin", "auditor"}, "Admin or Auditor access required.")
    return user


def _require_admin(authorization: str, db: Session) -> User:
    user = get_current_user(extract_bearer_token(authorization), db)
    require_roles(user, {"admin"}, "Admin access required.")
    return user


def _specialist_counts(db: Session) -> tuple[dict[int, int], dict[int, int]]:
    resolved_rows = (
        db.query(ServiceRequest.specialist_id, func.count(ServiceRequest.id))
        .filter(ServiceRequest.specialist_id.isnot(None), ServiceRequest.status == "Resolved")
        .group_by(ServiceRequest.specialist_id)
        .all()
    )
    active_rows = (
        db.query(ServiceRequest.specialist_id, func.count(ServiceRequest.id))
        .filter(ServiceRequest.specialist_id.isnot(None), ServiceRequest.status != "Resolved")
        .group_by(ServiceRequest.specialist_id)
        .all()
    )
    return dict(resolved_rows), dict(active_rows)


@router.get("/team")
def get_public_team(db: Session = Depends(get_db)):
    members = (
        db.query(User)
        .filter(User.role.in_(["responder", "admin", "Specialist", "Admin"]), User.is_approved == True)
        .order_by(User.role.asc(), User.id.asc())
        .all()
    )
    resolved_map, _ = _specialist_counts(db)
    return [
        {
            "id": m.id,
            "name": m.name,
            "role": normalize_role(m.role),
            "title": m.title or ("Team Lead" if normalize_role(m.role) == "admin" else "Security Responder"),
            "specialty": m.specialty or "Cybersecurity",
            "bio": m.bio or "Breachwyre Security Team",
            "resolved_count": resolved_map.get(m.id, 0),
            "avatar_url": format_upload_ref(m.avatar_url),
        }
        for m in members
    ]


@router.get("/admin/stats")
def get_admin_stats(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin_or_auditor(authorization, db)
    return {
        "totalRequests": db.query(ServiceRequest).count(),
        "activeSpecialists": db.query(User)
        .filter(User.role.in_(["responder", "Specialist"]), User.is_approved == True)
        .count(),
        "pendingApprovals": db.query(User)
        .filter(User.role.in_(["responder", "Specialist"]), User.is_approved == False)
        .count(),
        "totalUsers": db.query(User).count(),
        "openFindings": db.query(Finding).filter(Finding.status == "Open").count(),
    }


@router.get("/admin/cases")
def get_admin_cases(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin_or_auditor(authorization, db)
    cases = (
        db.query(ServiceRequest)
        .options(joinedload(ServiceRequest.client), joinedload(ServiceRequest.specialist))
        .order_by(ServiceRequest.created_at.desc())
        .all()
    )
    return [
        {
            "id": c.id,
            "title": c.title,
            "service_type": c.service_type,
            "target_scope": c.target_scope,
            "scope_attestation_id": c.scope_attestation_id,
            "category": c.category,
            "severity": c.severity,
            "status": c.status,
            "createdAt": c.created_at.isoformat() + "Z",
            "client": {"id": c.client.id, "name": c.client.name} if c.client else None,
            "specialist": {"id": c.specialist.id, "name": c.specialist.name} if c.specialist else None,
        }
        for c in cases
    ]


@router.get("/admin/activity")
def get_admin_activity(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin_or_auditor(authorization, db)
    logs = db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(100).all()
    return [
        {
            "id": a.id,
            "request_id": a.request_id,
            "actor": a.actor_name,
            "action": a.action,
            "timestamp": a.created_at.isoformat() + "Z",
        }
        for a in logs
    ]


@router.get("/audit-logs")
def get_audit_logs(limit: int = 100, authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin_or_auditor(authorization, db)
    capped = max(1, min(limit, 500))
    rows = db.query(AuditLog).order_by(AuditLog.id.desc()).limit(capped).all()
    return [
        {
            "id": r.id,
            "actor_id": r.actor_id,
            "actor_role": r.actor_role,
            "actor_email": r.actor_email,
            "action": r.action,
            "resource_type": r.resource_type,
            "resource_id": r.resource_id,
            "ip_address": r.ip_address,
            "user_agent": r.user_agent,
            "details": r.details,
            "prev_hash": r.prev_hash,
            "entry_hash": r.entry_hash,
            "created_at": r.created_at.isoformat() + "Z",
        }
        for r in rows
    ]


@router.get("/audit-logs/verify")
def verify_audit_logs_endpoint(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin_or_auditor(authorization, db)
    return verify_audit_chain(db)


@router.get("/admin/team")
def get_admin_team(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin_or_auditor(authorization, db)
    specialists = (
        db.query(User)
        .filter(User.role.in_(["responder", "Specialist"]))
        .order_by(User.id.asc())
        .all()
    )
    resolved_map, active_map = _specialist_counts(db)
    return [
        {
            "id": s.id,
            "name": s.name,
            "email": s.email,
            "role": normalize_role(s.role),
            "title": s.title or "Security Responder",
            "specialty": s.specialty or "Cybersecurity",
            "bio": s.bio or "",
            "is_approved": s.is_approved,
            "resolved_count": resolved_map.get(s.id, 0),
            "active_count": active_map.get(s.id, 0),
            "avatar_url": format_upload_ref(s.avatar_url),
        }
        for s in specialists
    ]


@router.post("/admin/team")
def create_team_member(
    req: TeamMemberCreateRequest,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    admin = _require_admin(authorization, db)
    email = req.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="A user with this email already exists.")

    target_role = normalize_role(req.role)
    if target_role not in ("responder", "auditor"):
        raise HTTPException(status_code=400, detail="Provisioned team role must be 'responder' or 'auditor'.")

    member = User(
        name=req.name.strip(),
        email=email,
        password_hash=hash_password(req.password or "TeamMember#2026!"),
        role=target_role,
        specialty=req.specialty.strip(),
        title=(req.title or ("Security Auditor" if target_role == "auditor" else "Security Responder")).strip(),
        bio=(req.bio or "").strip(),
        is_approved=req.is_approved if req.is_approved is not None else True,
    )
    db.add(member)
    db.flush()
    record_audit_event(
        db,
        action="admin.team.created",
        resource_type="user",
        resource_id=member.id,
        actor=admin,
        request=request,
        details={"target_role": target_role, "email": email},
    )
    db.commit()
    db.refresh(member)
    return {"status": "success", "message": f"{member.name} added to the team.", "member_id": member.id}


@router.put("/admin/team/{member_id}")
def update_team_member(
    member_id: int,
    req: TeamMemberUpdateRequest,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    admin = _require_admin(authorization, db)
    member = db.query(User).filter(User.id == member_id, User.role.in_(["responder", "Specialist", "auditor"])).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")

    if req.name is not None:
        member.name = req.name.strip()
    if req.specialty is not None:
        member.specialty = req.specialty.strip()
    if req.title is not None:
        member.title = req.title.strip()
    if req.bio is not None:
        member.bio = req.bio.strip()
    if req.is_approved is not None:
        member.is_approved = req.is_approved

    record_audit_event(
        db,
        action="admin.team.updated",
        resource_type="user",
        resource_id=member.id,
        actor=admin,
        request=request,
    )
    db.commit()
    return {"status": "success", "message": f"{member.name} updated."}


@router.post("/admin/team/{member_id}/approve")
def approve_team_member(
    member_id: int,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    admin = _require_admin(authorization, db)
    member = db.query(User).filter(User.id == member_id, User.role.in_(["responder", "Specialist"])).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")
    member.is_approved = True
    record_audit_event(
        db,
        action="admin.team.approved",
        resource_type="user",
        resource_id=member.id,
        actor=admin,
        request=request,
    )
    db.commit()
    return {"status": "Approved"}


@router.delete("/admin/team/{member_id}")
def delete_team_member(
    member_id: int,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    admin = _require_admin(authorization, db)
    member = db.query(User).filter(User.id == member_id, User.role.in_(["responder", "Specialist", "auditor"])).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")
    record_audit_event(
        db,
        action="admin.team.deleted",
        resource_type="user",
        resource_id=member.id,
        actor=admin,
        request=request,
        details={"email": member.email},
    )
    db.delete(member)
    db.commit()
    return {"status": "success", "message": "Team member removed."}


@router.post("/admin/team/{member_id}/avatar")
async def upload_member_avatar(
    member_id: int,
    request: Request,
    file: UploadFile = File(...),
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    admin = _require_admin(authorization, db)
    member = db.query(User).filter(User.id == member_id, User.role.in_(["responder", "Specialist"])).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")

    allowed_mimes = {"image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"}
    mime_type = (file.content_type or "image/png").lower()
    if mime_type not in allowed_mimes:
        raise HTTPException(status_code=400, detail="Unsupported image format. Use PNG, JPG, WEBP, or GIF.")

    file_bytes = await file.read()
    if len(file_bytes) > 2 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Profile photo too large (max 2MB).")

    encoded = base64.b64encode(file_bytes).decode("utf-8")
    data_uri = f"data:{mime_type};base64,{encoded}"
    member.avatar_url = data_uri
    record_audit_event(
        db,
        action="admin.team.avatar_updated",
        resource_type="user",
        resource_id=member.id,
        actor=admin,
        request=request,
    )
    db.commit()
    return {"status": "success", "avatar_url": data_uri}
