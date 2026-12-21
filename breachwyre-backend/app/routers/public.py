"""Public health, status, and contact routes."""

import re
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import APP_VERSION
from app.models.database import ContactMessage, get_db
from app.schemas.schemas import ContactRequest

router = APIRouter(tags=["Public"])


@router.get("/")
def root_status():
    return {
        "status": "online",
        "service": "Breachwyre Security Platform API",
        "version": APP_VERSION,
        "mission": "Cybersecurity Services, Penetration Testing & Awareness",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@router.get("/api/health")
def api_health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {
        "status": "healthy",
        "database": "connected",
        "version": APP_VERSION,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@router.post("/api/contact")
def submit_contact(req: ContactRequest, db: Session = Depends(get_db)):
    if not re.match(r"[^@]+@[^@]+\.[^@]+", req.email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    db.add(ContactMessage(name=req.name.strip(), email=req.email.strip(), message=req.message.strip()))
    db.commit()
    return {"status": "Success", "message": "Message received by the Breachwyre team."}
