"""Authentication routes for Requesters, Responders, Auditors, and Admins."""

import re
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    extract_bearer_token,
    format_upload_ref,
    get_current_user,
    hash_password,
    normalize_role,
    verify_password,
)
from app.models.database import User, get_db
from app.schemas.schemas import LoginRequest, RegisterRequest
from app.services.audit import record_audit_event

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": normalize_role(user.role),
        "specialty": user.specialty,
        "title": user.title,
        "avatar_url": format_upload_ref(user.avatar_url),
    }


@router.post("/register")
def register(req: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    email = req.email.strip().lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    # Self-registration strictly permits only 'requester' or pending 'responder' (never admin/auditor).
    requested_norm = normalize_role(req.role)
    if requested_norm in ("admin", "auditor"):
        raise HTTPException(status_code=403, detail="Admin and auditor accounts must be provisioned by an administrator.")

    requested_role = "responder" if requested_norm == "responder" else "requester"
    if requested_role == "responder" and not (req.specialty and req.specialty.strip()):
        raise HTTPException(status_code=400, detail="Please select your primary security specialty.")

    is_approved = requested_role == "requester"
    new_user = User(
        name=req.name.strip(),
        email=email,
        password_hash=hash_password(req.password),
        role=requested_role,
        specialty=req.specialty.strip() if requested_role == "responder" and req.specialty else None,
        title="Security Responder" if requested_role == "responder" else None,
        bio=req.bio.strip() if requested_role == "responder" and req.bio else None,
        is_approved=is_approved,
    )
    db.add(new_user)
    db.flush()

    record_audit_event(
        db,
        action="auth.register",
        resource_type="user",
        resource_id=new_user.id,
        actor=new_user,
        request=request,
        details={"role": requested_role, "is_approved": is_approved},
    )
    db.commit()
    db.refresh(new_user)

    token = create_access_token(new_user) if is_approved else None
    msg = (
        "Responder application submitted for administrator approval."
        if requested_role == "responder"
        else "Account created! Your workspace is ready."
    )
    return {"message": msg, "token": token, "user": _serialize_user(new_user)}


@router.post("/login")
def login(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    normalized_email = req.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(req.password, user.password_hash):
        record_audit_event(
            db,
            action="auth.login.failed",
            resource_type="user",
            resource_id=user.id if user else None,
            actor=user,
            request=request,
            details={"email": normalized_email},
            commit=True,
        )
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if normalize_role(user.role) == "responder" and not user.is_approved:
        record_audit_event(
            db,
            action="auth.login.blocked_unapproved",
            resource_type="user",
            resource_id=user.id,
            actor=user,
            request=request,
            commit=True,
        )
        raise HTTPException(status_code=403, detail="Your responder account is waiting for administrator approval.")

    record_audit_event(
        db,
        action="auth.login.success",
        resource_type="user",
        resource_id=user.id,
        actor=user,
        request=request,
        commit=True,
    )
    return {"token": create_access_token(user), "user": _serialize_user(user)}


@router.get("/me")
def me(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    return _serialize_user(user)
