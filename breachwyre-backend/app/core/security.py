"""Authentication, password hashing, JWT utilities, and strict RBAC enforcement."""

import os
from datetime import datetime, timedelta, timezone
from typing import Iterable, Optional

import bcrypt
import jwt
from fastapi import HTTPException, WebSocket
from sqlalchemy.orm import Session

from app.core.config import ACCESS_TOKEN_EXPIRE_HOURS, ALGORITHM, SECRET_KEY
from app.models.database import ServiceRequest, User

CANONICAL_ROLES = {"admin", "responder", "requester", "auditor"}

ROLE_ALIASES = {
    "admin": "admin",
    "team lead": "admin",
    "responder": "responder",
    "specialist": "responder",
    "expert": "responder",
    "requester": "requester",
    "client": "requester",
    "victim": "requester",
    "intern": "requester",
    "auditor": "auditor",
}


def normalize_role(raw_role: Optional[str]) -> str:
    """Map legacy or canonical role names into the four strict FYP RBAC roles."""
    if not raw_role:
        return "requester"
    return ROLE_ALIASES.get(raw_role.strip().lower(), "requester")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    exp = now + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    canonical = normalize_role(user.role)
    payload = {
        "sub": str(user.id),
        "id": user.id,
        "role": canonical,
        "name": user.name,
        "email": user.email,
        "iat": now,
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


def decode_token_payload(token: str) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        if not payload.get("id"):
            raise HTTPException(status_code=401, detail="Invalid token claims")
        return payload
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_current_user(token: str, db: Session) -> User:
    payload = decode_token_payload(token)
    user_id = payload.get("id")
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    role = normalize_role(user.role)
    if role == "responder" and not user.is_approved:
        raise HTTPException(status_code=403, detail="Responder account awaiting admin approval.")
    return user


def get_optional_user(authorization: Optional[str], db: Session) -> Optional[User]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        token = authorization.split(" ", 1)[1].strip()
        return get_current_user(token, db)
    except Exception:
        return None


def extract_ws_token(websocket: WebSocket, query_token: Optional[str] = None) -> Optional[str]:
    """Extract JWT from query param, Authorization header, or Sec-WebSocket-Protocol."""
    if query_token:
        return query_token.strip()
    auth_header = websocket.headers.get("authorization")
    if auth_header and auth_header.lower().startswith("bearer "):
        return auth_header.split(" ", 1)[1].strip()
    proto_header = websocket.headers.get("sec-websocket-protocol")
    if proto_header:
        for part in proto_header.split(","):
            item = part.strip()
            if item.startswith("bearer."):
                return item[len("bearer.") :]
    return None


def get_user_by_token_for_ws(token: Optional[str], db: Session) -> Optional[User]:
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user = db.query(User).filter(User.id == payload.get("id")).first()
        if not user:
            return None
        if normalize_role(user.role) == "responder" and not user.is_approved:
            return None
        return user
    except Exception:
        return None


def require_roles(user: User, allowed_roles: Iterable[str], detail: str = "Insufficient permissions.") -> str:
    """Enforce strict RBAC and return the user's normalized canonical role."""
    role = normalize_role(user.role)
    allowed_set = {normalize_role(r) for r in allowed_roles}
    if role not in allowed_set:
        raise HTTPException(status_code=403, detail=detail)
    return role


def can_access_case(user: User, case: Optional[ServiceRequest], write: bool = False) -> bool:
    """Centralized IDOR guard for case, attachment, finding, and chat resources."""
    if not case or not user:
        return False
    role = normalize_role(user.role)
    if role == "admin":
        return True
    if role == "auditor":
        return not write
    if role == "requester":
        return case.client_id == user.id
    if role == "responder":
        return case.specialist_id == user.id
    return False


def format_upload_ref(val: Optional[str]) -> Optional[str]:
    if not val:
        return None
    if val.startswith("data:") or val.startswith("http://") or val.startswith("https://"):
        return val
    return f"/api/uploads/{os.path.basename(val)}"
