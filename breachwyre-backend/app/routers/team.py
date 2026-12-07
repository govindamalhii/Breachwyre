"""Team roster, leaderboard, and Team Lead (Admin) management routes."""

import base64
from fastapi import APIRouter, Depends, File, Header, HTTPException, UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import extract_bearer_token, format_upload_ref, get_current_user, hash_password
from app.models.database import AuditLog, Finding, Incident, User, get_db
from app.schemas.schemas import AdminCreateExpertRequest, AdminUpdateExpertRequest

router = APIRouter(prefix="/api", tags=["Team & Admin"])


def _require_admin(authorization: str, db: Session) -> User:
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin":
        raise HTTPException(status_code=403, detail="Team Lead (Admin) access required.")
    return user


@router.get("/experts")
@router.get("/team")
def get_public_team(db: Session = Depends(get_db)):
    members = (
        db.query(User)
        .filter(User.role.in_(["Expert", "Admin"]), User.is_verified == True)
        .order_by(User.is_core_team.desc(), User.role.asc(), User.id.asc())
        .all()
    )
    res = []
    for m in members:
        resolved = db.query(Incident).filter(Incident.assigned_expert_id == m.id, Incident.status == "Resolved").count()
        active = db.query(Incident).filter(Incident.assigned_expert_id == m.id, Incident.status != "Resolved").count()
        res.append(
            {
                "id": m.id,
                "name": m.name,
                "role": m.role,
                "team_title": m.team_title or ("Project Lead" if m.role == "Admin" else "Security Specialist"),
                "expertise": m.expertise or "Cyber Defense",
                "background": m.background or "Breachwyre Core Security Team",
                "country": m.country or "Pakistan",
                "portfolio_url": m.portfolio_url,
                "is_verified": m.is_verified,
                "is_core_team": bool(m.is_core_team),
                "resolved_count": resolved,
                "active_count": active,
                "profile_picture": format_upload_ref(m.profile_picture),
            }
        )
    return res


@router.get("/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    results = (
        db.query(
            User,
            func.count(Incident.id).label("resolved_count"),
        )
        .outerjoin(
            Incident,
            (Incident.assigned_expert_id == User.id) & (Incident.status == "Resolved"),
        )
        .filter(User.role == "Expert", User.is_verified == True)
        .group_by(User.id)
        .all()
    )

    board = []
    for exp, resolved_count in results:
        findings_count = db.query(Finding).filter(Finding.author_id == exp.id).count()
        board.append(
            {
                "id": exp.id,
                "name": exp.name,
                "team_title": exp.team_title or "Security Specialist",
                "expertise": exp.expertise,
                "background": exp.background or "Breachwyre Specialist",
                "is_verified": exp.is_verified,
                "resolved_count": resolved_count or 0,
                "findings_count": findings_count,
                "profile_picture": format_upload_ref(exp.profile_picture),
            }
        )
    board.sort(key=lambda x: (x["resolved_count"], x["findings_count"]), reverse=True)
    return board


@router.get("/admin/stats")
def get_admin_stats(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    active_experts = db.query(User).filter(User.role == "Expert", User.is_verified == True).count()
    pending = db.query(User).filter(User.role == "Expert", User.is_verified == False).count()
    open_findings = db.query(Finding).filter(Finding.status == "Open").count()
    return {
        "totalIncidents": db.query(Incident).count(),
        "activeExperts": active_experts,
        "totalExperts": active_experts,
        "pendingVerifications": pending,
        "unverifiedExperts": pending,
        "totalUsers": db.query(User).count(),
        "openFindings": open_findings,
    }


@router.get("/admin/incidents")
def get_admin_incidents(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    incs = db.query(Incident).order_by(Incident.created_at.desc()).all()
    if not incs:
        return []

    user_ids = {i.reporter_id for i in incs} | {i.assigned_expert_id for i in incs if i.assigned_expert_id}
    users = db.query(User).filter(User.id.in_(user_ids)).all() if user_ids else []
    u_map = {u.id: u.name for u in users}

    return [
        {
            "id": inc.id,
            "title": inc.title or f"{inc.category} Request",
            "service_type": inc.service_type or "Incident Triage",
            "category": inc.category,
            "severity": inc.severity,
            "status": inc.status,
            "createdAt": inc.created_at.isoformat() + "Z",
            "reporter": {"name": u_map.get(inc.reporter_id)},
            "assignedExpert": {"id": inc.assigned_expert_id, "name": u_map.get(inc.assigned_expert_id)}
            if inc.assigned_expert_id
            else None,
        }
        for inc in incs
    ]


@router.get("/admin/auditlogs")
def get_admin_auditlogs(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(100).all()
    return [
        {
            "id": a.id,
            "incident_id": a.incident_id,
            "timestamp": a.timestamp.isoformat() + "Z",
            "action": a.action,
        }
        for a in logs
    ]


@router.get("/admin/unverified-experts")
def get_unverified_experts(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    exps = db.query(User).filter(User.role == "Expert", User.is_verified == False).all()
    return [
        {
            "id": e.id,
            "name": e.name,
            "email": e.email,
            "expertise": e.expertise,
            "team_title": e.team_title,
            "cnic_front": format_upload_ref(e.cnic_front),
        }
        for e in exps
    ]


@router.post("/admin/verify-expert/{expert_id}")
def verify_expert(expert_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    exp = db.query(User).filter(User.id == expert_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Team member not found.")
    exp.is_verified = True
    exp.is_core_team = True
    db.commit()
    return {"status": "Verified"}


@router.get("/admin/experts")
def get_all_admin_experts(authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    experts = db.query(User).filter(User.role == "Expert").order_by(User.is_core_team.desc(), User.id.asc()).all()
    res = []
    for e in experts:
        resolved = db.query(Incident).filter(Incident.assigned_expert_id == e.id, Incident.status == "Resolved").count()
        active = db.query(Incident).filter(Incident.assigned_expert_id == e.id, Incident.status != "Resolved").count()
        res.append(
            {
                "id": e.id,
                "name": e.name,
                "email": e.email,
                "team_title": e.team_title or "Security Specialist",
                "expertise": e.expertise or "Cyber Defense",
                "background": e.background or "Breachwyre Core Team Member",
                "portfolio_url": e.portfolio_url,
                "country": e.country or "Pakistan",
                "is_verified": e.is_verified,
                "is_core_team": bool(e.is_core_team),
                "resolved_count": resolved,
                "active_count": active,
                "profile_picture": format_upload_ref(e.profile_picture),
                "cnic_front": format_upload_ref(e.cnic_front),
            }
        )
    return res


@router.post("/admin/experts")
def create_admin_expert(req: AdminCreateExpertRequest, authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    if db.query(User).filter(User.email == req.email.strip().lower()).first():
        raise HTTPException(status_code=400, detail="A user with this email already exists.")

    new_expert = User(
        name=req.name.strip(),
        email=req.email.strip().lower(),
        password_hash=hash_password(req.password or "ExpertSecure#2026!"),
        role="Expert",
        expertise=req.expertise,
        team_title=req.team_title or "Security Specialist",
        background=req.background,
        country=req.country,
        portfolio_url=req.portfolio_url,
        profile_picture=req.profile_picture,
        is_verified=req.is_verified if req.is_verified is not None else True,
        is_email_verified=True,
        is_core_team=True,
    )
    db.add(new_expert)
    db.commit()
    db.refresh(new_expert)
    return {"status": "success", "message": f"{new_expert.name} added to the team.", "expert_id": new_expert.id}


@router.put("/admin/experts/{expert_id}")
def update_admin_expert(
    expert_id: int,
    req: AdminUpdateExpertRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    _require_admin(authorization, db)
    expert = db.query(User).filter(User.id == expert_id, User.role == "Expert").first()
    if not expert:
        raise HTTPException(status_code=404, detail="Team member not found.")

    if req.name is not None:
        expert.name = req.name
    if req.expertise is not None:
        expert.expertise = req.expertise
    if req.team_title is not None:
        expert.team_title = req.team_title
    if req.background is not None:
        expert.background = req.background
    if req.country is not None:
        expert.country = req.country
    if req.portfolio_url is not None:
        expert.portfolio_url = req.portfolio_url
    if req.profile_picture is not None:
        expert.profile_picture = req.profile_picture
    if req.is_verified is not None:
        expert.is_verified = req.is_verified

    db.commit()
    return {"status": "success", "message": f"Team member #{expert_id} updated."}


@router.delete("/admin/experts/{expert_id}")
def delete_admin_expert(expert_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    _require_admin(authorization, db)
    expert = db.query(User).filter(User.id == expert_id, User.role == "Expert").first()
    if not expert:
        raise HTTPException(status_code=404, detail="Team member not found.")
    db.delete(expert)
    db.commit()
    return {"status": "success", "message": f"Team member #{expert_id} removed."}


@router.post("/admin/experts/{expert_id}/upload-photo")
async def upload_expert_photo(
    expert_id: int,
    file: UploadFile = File(...),
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    _require_admin(authorization, db)
    expert = db.query(User).filter(User.id == expert_id, User.role == "Expert").first()
    if not expert:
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
    expert.profile_picture = data_uri
    db.commit()
    return {"status": "success", "profile_picture": data_uri}
