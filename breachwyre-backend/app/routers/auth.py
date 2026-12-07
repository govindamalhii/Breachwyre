"""Authentication routes for clients, specialists, and team leads."""

import base64
import re
from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    extract_bearer_token,
    format_upload_ref,
    get_current_user,
    hash_password,
    validate_upload_size,
    verify_password,
)
from app.models.database import User, get_db
from app.schemas.schemas import LoginRequest, VerifyEmailRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "expertise": user.expertise,
        "team_title": user.team_title,
        "is_core_team": bool(user.is_core_team),
        "profile_picture": format_upload_ref(user.profile_picture),
    }


@router.post("/register")
async def register(
    name: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    role: str = Form("Victim"),
    expertise: str = Form(None),
    country: str = Form("Pakistan"),
    background: str = Form(None),
    portfolio_url: str = Form(None),
    team_title: str = Form(None),
    cnic_front: UploadFile = File(None),
    cnic_back: UploadFile = File(None),
    profile_pic: UploadFile = File(None),
    db: Session = Depends(get_db),
):
    if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")
    if db.query(User).filter(User.email == email.strip().lower()).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    validate_upload_size(cnic_front, max_mb=5)
    validate_upload_size(profile_pic, max_mb=3)

    requested_role = role if role in ("Victim", "Expert") else "Victim"
    is_verified = True if requested_role == "Victim" else False

    async def to_data_uri(file_obj: UploadFile):
        if not file_obj:
            return None
        raw = await file_obj.read()
        encoded = base64.b64encode(raw).decode("utf-8")
        mime_type = file_obj.content_type or "image/png"
        return f"data:{mime_type};base64,{encoded}"

    cert_uri = None
    if requested_role == "Expert":
        if not expertise:
            raise HTTPException(status_code=400, detail="Please select your primary security specialty.")
        cert_uri = await to_data_uri(cnic_front)

    profile_uri = await to_data_uri(profile_pic)

    new_user = User(
        name=name.strip(),
        email=email.strip().lower(),
        password_hash=hash_password(password),
        role=requested_role,
        expertise=expertise if requested_role == "Expert" else None,
        team_title=team_title or ("Team Specialist" if requested_role == "Expert" else None),
        background=background if requested_role == "Expert" else None,
        country=country,
        portfolio_url=portfolio_url if requested_role == "Expert" else None,
        cnic_front=cert_uri,
        profile_picture=profile_uri,
        is_verified=is_verified,
        is_email_verified=True,
        is_core_team=False,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token(new_user) if is_verified else None
    msg = (
        "Specialist profile submitted for Team Lead approval."
        if requested_role == "Expert"
        else "Workspace ready! You can now request pentests or security triage."
    )
    return {"message": msg, "token": token, "user": _serialize_user(new_user)}


@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if user.role == "Expert" and not user.is_verified:
        raise HTTPException(status_code=403, detail="Your specialist account is awaiting Team Lead approval.")

    token = create_access_token(user)
    return {"token": token, "user": _serialize_user(user)}


@router.get("/me")
def me(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    return _serialize_user(user)


@router.post("/verify-email")
def verify_email(req: VerifyEmailRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.is_email_verified:
        return {"status": "success", "message": "Email already verified"}
    if not user.email_verification_otp or user.email_verification_otp != req.otp:
        raise HTTPException(status_code=400, detail="Invalid verification code")

    user.is_email_verified = True
    user.email_verification_otp = None
    db.commit()
    if user.role == "Expert" and not user.is_verified:
        return {"status": "success", "message": "Email verified. Specialist account awaits Team Lead approval."}
    token = create_access_token(user)
    return {"token": token, "user": _serialize_user(user)}
