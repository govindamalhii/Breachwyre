"""Team roster and Team Lead (Admin) management routes."""

import base64
from fastapi import APIRouter, Depends, File, Header, HTTPException, UploadFile
from sqlalchemy.orm import Session, joinedload

from app.core.security import extract_bearer_token, format_upload_ref, get_current_user, hash_password
from app.models.database import ActivityLog, Finding, ServiceRequest, User, get_db
from app.schemas.schemas import TeamMemberCreateRequest, TeamMemberUpdateRequest

router = APIRouter(prefix="/api", tags=["Team & Admin"])


def _require_admin(authorization: str, db: Session) -> User:
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin":
        raise HTTPException(status_code=403, detail="Team Lead (Admin) access required.")
    return user


@router.get("/team")
def get_public_team(db: Session = Depends(get_db)):
    members = (
        db.query(User)
        .filter(User.role.in_(["Specialist", "Admin"]), User.is_approved == True)
        .order_by(User.role.asc(), User.id.asc())
        .all()
    )
    res = []
    for m in members:
        resolved = (
            db.query(ServiceRequest)
            .filter(ServiceRequest.specialist_id == m.id, ServiceRequest.status == "Resolved")
            .count()
        )
        res.append(
            {
                "id": m.id,
                "name": m.name,
                "role": m.role,
                "title": m.title or ("Team Lead" if m.role == "Admin" else "Security Specialist"),
                "specialty": m.specialty or "Cybersecurity",
                "bio": m.bio or "Breachwyre Security Team",
                "resolved_count": resolved,
                "avatar_url": format_upload_ref(m.avatar_url),
            }
        )
    return res


@router.get("/admin/stats")
def get_admin_stats(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    return {
        "totalRequests": db.query(ServiceRequest).count(),
        "activeSpecialists": db.query(User).filter(User.role == "Specialist", User.is_approved == True).count(),
        "pendingApprovals": db.query(User).filter(User.role == "Specialist", User.is_approved == False).count(),
        "totalUsers": db.query(User).count(),
        "openFindings": db.query(Finding).filter(Finding.status == "Open").count(),
    }


@router.get("/admin/cases")
def get_admin_cases(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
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
    _require_admin(authorization, db)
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


@router.get("/admin/team")
def get_admin_team(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    specialists = db.query(User).filter(User.role == "Specialist").order_by(User.id.asc()).all()
    res = []
    for s in specialists:
        resolved = (
            db.query(ServiceRequest)
            .filter(ServiceRequest.specialist_id == s.id, ServiceRequest.status == "Resolved")
            .count()
        )
        active = (
            db.query(ServiceRequest)
            .filter(ServiceRequest.specialist_id == s.id, ServiceRequest.status != "Resolved")
            .count()
        )
        res.append(
            {
                "id": s.id,
                "name": s.name,
                "email": s.email,
                "title": s.title or "Security Specialist",
                "specialty": s.specialty or "Cybersecurity",
                "bio": s.bio or "",
                "is_approved": s.is_approved,
                "resolved_count": resolved,
                "active_count": active,
                "avatar_url": format_upload_ref(s.avatar_url),
            }
        )
    return res


@router.post("/admin/team")
def create_team_member(req: TeamMemberCreateRequest, authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    email = req.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="A user with this email already exists.")

    member = User(
        name=req.name.strip(),
        email=email,
        password_hash=hash_password(req.password or "TeamMember#2026!"),
        role="Specialist",
        specialty=req.specialty.strip(),
        title=(req.title or "Security Specialist").strip(),
        bio=(req.bio or "").strip(),
        is_approved=req.is_approved if req.is_approved is not None else True,
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return {"status": "success", "message": f"{member.name} added to the team.", "member_id": member.id}


@router.put("/admin/team/{member_id}")
def update_team_member(
    member_id: int,
    req: TeamMemberUpdateRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    _require_admin(authorization, db)
    member = db.query(User).filter(User.id == member_id, User.role == "Specialist").first()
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

    db.commit()
    return {"status": "success", "message": f"{member.name} updated."}


@router.post("/admin/team/{member_id}/approve")
def approve_team_member(member_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    member = db.query(User).filter(User.id == member_id, User.role == "Specialist").first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")
    member.is_approved = True
    db.commit()
    return {"status": "Approved"}


@router.delete("/admin/team/{member_id}")
def delete_team_member(member_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    member = db.query(User).filter(User.id == member_id, User.role == "Specialist").first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")
    db.delete(member)
    db.commit()
    return {"status": "success", "message": "Team member removed."}


@router.post("/admin/team/{member_id}/avatar")
async def upload_member_avatar(
    member_id: int,
    file: UploadFile = File(...),
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    _require_admin(authorization, db)
    member = db.query(User).filter(User.id == member_id, User.role == "Specialist").first()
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
    db.commit()
    return {"status": "success", "avatar_url": data_uri}
