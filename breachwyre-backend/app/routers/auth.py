"""Authentication routes for Clients, Specialists, and Team Lead (Admin)."""

import re
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    extract_bearer_token,
    format_upload_ref,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.database import User, get_db
from app.schemas.schemas import LoginRequest, RegisterRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "specialty": user.specialty,
        "title": user.title,
        "avatar_url": format_upload_ref(user.avatar_url),
    }


@router.post("/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    email = req.email.strip().lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    requested_role = "Specialist" if req.role in ("Specialist", "Expert") else "Client"
    if requested_role == "Specialist" and not (req.specialty and req.specialty.strip()):
        raise HTTPException(status_code=400, detail="Please select your primary security specialty.")

    is_approved = requested_role == "Client"
    new_user = User(
        name=req.name.strip(),
        email=email,
        password_hash=hash_password(req.password),
        role=requested_role,
        specialty=req.specialty.strip() if requested_role == "Specialist" and req.specialty else None,
        title="Security Specialist" if requested_role == "Specialist" else None,
        bio=req.bio.strip() if requested_role == "Specialist" and req.bio else None,
        is_approved=is_approved,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token(new_user) if is_approved else None
    msg = (
        "Specialist application submitted for Team Lead approval."
        if requested_role == "Specialist"
        else "Account created! Your workspace is ready."
    )
    return {"message": msg, "token": token, "user": _serialize_user(new_user)}


@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if user.role == "Specialist" and not user.is_approved:
        raise HTTPException(status_code=403, detail="Your specialist account is waiting for Team Lead approval.")

    return {"token": create_access_token(user), "user": _serialize_user(user)}


@router.get("/me")
def me(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    return _serialize_user(user)
