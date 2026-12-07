"""Cyber Awareness Lab, checklists, and live plain-language CISA threat advisories."""

import time
from typing import Optional
import requests
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_optional_user
from app.models.database import AwarenessProgress, get_db
from app.schemas.schemas import AwarenessSubmitRequest
from app.services.awareness import (
    AWARENESS_MODULES,
    HYGIENE_CHECKLISTS,
    enrich_cve_plain_language,
    evaluate_module_answer,
    get_public_modules,
)

router = APIRouter(prefix="/api", tags=["Awareness & Threat Intel"])

THREAT_CACHE = {"data": [], "timestamp": 0.0}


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
def get_threat_intel():
    global THREAT_CACHE
    if time.time() - THREAT_CACHE["timestamp"] < 3600 and len(THREAT_CACHE["data"]) > 0:
        return THREAT_CACHE["data"]

    try:
        headers = {"User-Agent": "Breachwyre-Security-Platform/2.0"}
        r = requests.get(
            "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
            headers=headers,
            timeout=5,
        )
        if r.status_code == 200:
            vulns = r.json().get("vulnerabilities", [])
            recent = sorted(vulns, key=lambda x: x.get("dateAdded", ""), reverse=True)[:8]
            results = [
                enrich_cve_plain_language(
                    v.get("cveID", "CISA-KEV"),
                    v.get("vulnerabilityName", "Active Vulnerability"),
                    v.get("dateAdded", ""),
                )
                for v in recent
            ]
            THREAT_CACHE["data"] = results
            THREAT_CACHE["timestamp"] = time.time()
            return results
    except Exception as exc:
        print(f"Threat intel fetch fallback active: {exc}")

    fallback = [
        ("CVE-2024-3094", "XZ Utils Malicious Backdoor Execution", "2024-03-29"),
        ("CVE-2024-3400", "Palo Alto PAN-OS Command Injection", "2024-04-12"),
        ("CVE-2023-46805", "Ivanti Connect Secure Authentication Bypass", "2024-01-10"),
        ("CVE-2023-4966", "Citrix NetScaler ADC Buffer Overflow", "2023-10-18"),
    ]
    return [enrich_cve_plain_language(cve, name, date) for cve, name, date in fallback]
