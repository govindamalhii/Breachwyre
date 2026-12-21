"""Cyber Awareness Lab, checklists, and resilient CISA KEV threat advisories."""

from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.core.security import extract_bearer_token, get_current_user, get_optional_user, require_roles
from app.models.database import AwarenessProgress, ThreatFeedState, get_db
from app.schemas.schemas import AwarenessSubmitRequest
from app.services.audit import record_audit_event
from app.services.awareness import (
    AWARENESS_MODULES,
    HYGIENE_CHECKLISTS,
    evaluate_module_answer,
    get_public_modules,
)
from app.services.threat_intel import get_threat_intel_feed, ingest_cisa_kev, reset_memory_cache

router = APIRouter(prefix="/api", tags=["Awareness & Threat Intel"])


@router.get("/awareness/modules")
def list_awareness_modules(
    session_key: Optional[str] = None,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    user = get_optional_user(authorization, db)
    completed = []
    if user:
        completed = db.query(AwarenessProgress).filter(AwarenessProgress.user_id == user.id).all()
    elif session_key:
        completed = db.query(AwarenessProgress).filter(AwarenessProgress.session_key == session_key).all()

    progress_map = {
        p.module_id: {"selected_option": p.selected_option, "is_correct": p.is_correct}
        for p in completed
    }
    total_modules = len(AWARENESS_MODULES)
    correct_count = sum(1 for p in progress_map.values() if p["is_correct"])
    readiness_score = int(round((correct_count / total_modules) * 100)) if total_modules else 0

    return {
        "modules": get_public_modules(),
        "checklists": HYGIENE_CHECKLISTS,
        "progress": progress_map,
        "stats": {
            "completed_count": len(progress_map),
            "correct_count": correct_count,
            "total_modules": total_modules,
            "readiness_score": readiness_score,
        },
    }


@router.post("/awareness/submit")
def submit_awareness_answer(
    req: AwarenessSubmitRequest,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    result = evaluate_module_answer(req.module_id, req.selected_option)
    if not result:
        raise HTTPException(status_code=404, detail="Awareness module not found")

    user = get_optional_user(authorization, db)
    existing = None
    if user:
        existing = (
            db.query(AwarenessProgress)
            .filter(AwarenessProgress.user_id == user.id, AwarenessProgress.module_id == req.module_id)
            .first()
        )
    elif req.session_key:
        existing = (
            db.query(AwarenessProgress)
            .filter(AwarenessProgress.session_key == req.session_key, AwarenessProgress.module_id == req.module_id)
            .first()
        )

    if existing:
        existing.selected_option = req.selected_option
        existing.is_correct = result["is_correct"]
    else:
        db.add(
            AwarenessProgress(
                user_id=user.id if user else None,
                session_key=req.session_key,
                module_id=req.module_id,
                selected_option=req.selected_option,
                is_correct=result["is_correct"],
            )
        )
    db.commit()
    return result


@router.get("/threat-intel")
def get_threat_intel(response: Response, limit: int = 8, db: Session = Depends(get_db)):
    capped = max(1, min(limit, 25))
    items, source = get_threat_intel_feed(db, limit=capped)
    response.headers["X-Threat-Feed-Status"] = source
    return items


@router.get("/threat-intel/status")
def get_threat_intel_status(db: Session = Depends(get_db)):
    state = db.query(ThreatFeedState).filter(ThreatFeedState.feed_name == "cisa_kev").first()
    if not state:
        return {"feed_name": "cisa_kev", "item_count": 0, "last_success_at": None, "last_error": None}
    return {
        "feed_name": state.feed_name,
        "catalog_version": state.catalog_version,
        "item_count": state.item_count,
        "last_success_at": state.last_success_at.isoformat() + "Z" if state.last_success_at else None,
        "last_attempt_at": state.last_attempt_at.isoformat() + "Z" if state.last_attempt_at else None,
        "last_error": state.last_error,
    }


@router.post("/threat-intel/sync")
def trigger_threat_intel_sync(
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    admin = get_current_user(extract_bearer_token(authorization), db)
    require_roles(admin, {"admin"}, "Only administrators can manually trigger threat-feed synchronization.")
    reset_memory_cache()
    result = ingest_cisa_kev(db)
    record_audit_event(
        db,
        action="threat_intel.sync",
        resource_type="threat_feed",
        resource_id="cisa_kev",
        actor=admin,
        request=request,
        details=result,
        commit=True,
    )
    return result
