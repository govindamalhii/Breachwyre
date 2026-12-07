"""Authentication, password hashing, JWT utilities, and upload helpers."""

import os
import uuid
from datetime import datetime, timedelta
from typing import Optional

import bcrypt
import jwt
from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import ACCESS_TOKEN_EXPIRE_HOURS, ALGORITHM, SECRET_KEY
from app.models.database import User


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user: User) -> str:
    exp = datetime.utcnow() + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    payload = {
        "id": user.id,
        "role": user.role,
        "name": user.name,
        "email": user.email,
        "exp": exp,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def extract_bearer_token(authorization: Optional[str]) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Empty bearer token")
    return token


def get_current_user(token: str, db: Session) -> User:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("id")
        user = db.query(User).filter(User.id == user_id).first()
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        if user.role == "Expert" and not user.is_verified:
            raise HTTPException(status_code=403, detail="Specialist account awaiting Team Lead approval.")
        return user
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_optional_user(authorization: Optional[str], db: Session) -> Optional[User]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        token = authorization.split(" ", 1)[1].strip()
        return get_current_user(token, db)
    except Exception:
        return None


def get_user_by_token_for_ws(token: Optional[str], db: Session) -> Optional[User]:
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user = db.query(User).filter(User.id == payload.get("id")).first()
        if user and user.role == "Expert" and not user.is_verified:
            return None
        return user
    except Exception:
        return None


def format_upload_ref(val: Optional[str]) -> Optional[str]:
    if not val:
        return None
    if val.startswith("data:") or val.startswith("http://") or val.startswith("https://"):
        return val
    return f"/api/uploads/{os.path.basename(val)}"


def secure_filename(filename: str) -> str:
    basename = os.path.basename(filename)
    safe_name = "".join(c for c in basename if c.isalpha() or c.isdigit() or c in " .-_").rstrip()
    return f"{uuid.uuid4().hex[:8]}_{safe_name or 'artifact'}"


def validate_upload_size(file: Optional[UploadFile], max_mb: int = 5) -> None:
    if not file:
        return
    file.file.seek(0, 2)
    size = file.file.tell()
    file.file.seek(0)
    if size > max_mb * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"File {file.filename} exceeds the {max_mb}MB upload limit.",
        )
