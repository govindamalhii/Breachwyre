"""Security service cases, pentest findings, evidence retrieval, and lifecycle routes."""

import hashlib
import os
from typing import List
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.config import SQLALCHEMY_DATABASE_URL
from app.core.security import extract_bearer_token, get_current_user
from app.models.database import AuditLog, Evidence, Finding, Incident, User, get_db
from app.schemas.schemas import (
    CaseAssignRequest,
    CaseStageUpdateRequest,
    FindingCreateRequest,
    FindingUpdateRequest,
    IncidentRequest,
)
from app.services.triage import (
    calculate_security_score,
    classify_request,
    match_team_specialist,
    scan_evidence_background,
)

router = APIRouter(prefix="/api", tags=["Cases & Pentest Findings"])

VALID_STAGES = {"Submitted", "Triaged", "In Progress", "Verification", "Resolved"}
VALID_SEVERITIES = {"Critical", "High", "Medium", "Low", "Info"}


def _serialize_findings(findings: List[Finding]) -> List[dict]:
    return [
        {
            "id": f.id,
            "incident_id": f.incident_id,
            "title": f.title,
            "severity": f.severity,
            "affected_asset": f.affected_asset,
            "description": f.description,
            "recommendation": f.recommendation,
            "status": f.status,
            "createdAt": f.created_at.isoformat() + "Z",
        }
        for f in findings
    ]


def _serialize_case(inc: Incident, db: Session, include_reporter: bool = False) -> dict:
    evs = db.query(Evidence).filter(Evidence.incident_id == inc.id).all()
    exp = db.query(User).filter(User.id == inc.assigned_expert_id).first() if inc.assigned_expert_id else None
    rep = db.query(User).filter(User.id == inc.reporter_id).first() if include_reporter else None
    findings = db.query(Finding).filter(Finding.incident_id == inc.id).order_by(Finding.created_at.desc()).all()
    logs = db.query(AuditLog).filter(AuditLog.incident_id == inc.id).order_by(AuditLog.timestamp.asc()).all()

    data = {
        "id": inc.id,
        "title": inc.title or f"{inc.category} Request",
        "description": inc.description,
        "category": inc.category,
        "service_type": inc.service_type or "Incident Triage",
        "target_scope": inc.target_scope,
        "severity": inc.severity,
        "status": inc.status,
        "triage_note": inc.ai_summary,
        "security_score": calculate_security_score(findings),
        "createdAt": inc.created_at.isoformat() + "Z",
        "assignedExpert": {
            "id": exp.id,
            "name": exp.name,
            "expertise": exp.expertise,
            "team_title": exp.team_title,
        }
        if exp
        else None,
        "evidence": [
            {
                "id": e.id,
                "file_name": e.file_name,
                "sha256_hash": e.sha256_hash,
                "sandbox_status": e.sandbox_status,
                "sandbox_report": e.sandbox_report,
            }
            for e in evs
        ],
        "findings": _serialize_findings(findings),
        "audit_logs": [{"timestamp": a.timestamp.isoformat() + "Z", "action": a.action} for a in logs],
    }
    if include_reporter:
        data["reporter"] = {"id": rep.id, "name": rep.name, "email": rep.email} if rep else None
    return data


@router.post("/cases")
@router.post("/incident")
def create_service_case(
    req: IncidentRequest,
    background_tasks: BackgroundTasks,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    client = get_current_user(extract_bearer_token(authorization), db)
    category, severity, triage_note = classify_request(req.service_type, req.description)
    specialist = match_team_specialist(db, category)

    case_title = req.title.strip() if req.title else f"{req.service_type}: {category}"

    new_case = Incident(
        reporter_id=client.id,
        assigned_expert_id=specialist.id if specialist else None,
        title=case_title,
        description=req.description.strip(),
        category=category,
        service_type=req.service_type,
        target_scope=req.target_scope.strip() if req.target_scope else None,
        severity=severity,
        bounty_amount=0.0,
        status="Triaged" if specialist else "Submitted",
        ai_summary=triage_note,
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)

    db.add(AuditLog(incident_id=new_case.id, action=f"Service request submitted ({req.service_type})."))

    has_attachment = bool(req.evidenceContent and len(req.evidenceContent.strip()) > 0)
    if has_attachment:
        digest = hashlib.sha256(req.evidenceContent.encode("utf-8", errors="ignore")).hexdigest()
        safe_file_name = os.path.basename(req.fileName or "evidence.txt") or "evidence.txt"
        ev = Evidence(
            incident_id=new_case.id,
            file_name=safe_file_name,
            sha256_hash=digest,
            encrypted_evidence=req.evidenceContent,
            sandbox_status="Scanning...",
        )
        db.add(ev)
        db.commit()
        db.refresh(ev)
        db.add(AuditLog(incident_id=new_case.id, action=f"File '{ev.file_name}' hashed (SHA-256) and queued for check."))
        background_tasks.add_task(scan_evidence_background, ev.id, SQLALCHEMY_DATABASE_URL)

    if specialist:
        db.add(
            AuditLog(
                incident_id=new_case.id,
                action=f"Assigned to team member: {specialist.name} ({specialist.team_title or specialist.expertise}).",
            )
        )
    db.commit()

    return {
        "status": "Success",
        "incident_id": new_case.id,
        "case": _serialize_case(new_case, db),
    }


@router.get("/my-incidents")
@router.get("/cases/my")
def get_my_cases(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    cases = db.query(Incident).filter(Incident.reporter_id == user.id).order_by(Incident.created_at.desc()).all()
    return [_serialize_case(c, db) for c in cases]


@router.get("/expert/incidents")
@router.get("/cases/assigned")
def get_assigned_cases(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role not in ("Expert", "Admin"):
        raise HTTPException(status_code=403, detail="Team access required")
    query = db.query(Incident)
    if user.role == "Expert":
        query = query.filter(Incident.assigned_expert_id == user.id)
    cases = query.order_by(Incident.created_at.desc()).all()
    return [_serialize_case(c, db, include_reporter=True) for c in cases]


@router.patch("/cases/{case_id}/stage")
def update_case_stage(
    case_id: int,
    req: CaseStageUpdateRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    inc = db.query(Incident).filter(Incident.id == case_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Case not found")
    if user.role != "Admin" and not (user.role == "Expert" and inc.assigned_expert_id == user.id):
        raise HTTPException(status_code=403, detail="Only the assigned specialist or Team Lead can update stage.")
    if req.status not in VALID_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid stage. Choose from: {', '.join(sorted(VALID_STAGES))}")

    inc.status = req.status
    note_suffix = f" Note: {req.note.strip()}" if req.note else ""
    db.add(AuditLog(incident_id=inc.id, action=f"{user.name} updated case stage to '{req.status}'.{note_suffix}"))
    db.commit()
    return {"status": "Success", "case": _serialize_case(inc, db, include_reporter=True)}


@router.post("/cases/{case_id}/assign")
def assign_case_specialist(
    case_id: int,
    req: CaseAssignRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin":
        raise HTTPException(status_code=403, detail="Team Lead privileges required")
    inc = db.query(Incident).filter(Incident.id == case_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Case not found")
    specialist = db.query(User).filter(User.id == req.expert_id, User.role == "Expert").first()
    if not specialist:
        raise HTTPException(status_code=404, detail="Team specialist not found")

    inc.assigned_expert_id = specialist.id
    if inc.status == "Submitted":
        inc.status = "Triaged"
    db.add(AuditLog(incident_id=inc.id, action=f"Team Lead assigned case to {specialist.name}."))
    db.commit()
    return {"status": "Success", "assigned_to": specialist.name}


@router.post("/incident/{incident_id}/resolve")
def resolve_incident(incident_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Case not found")
    if user.role != "Admin" and not (user.role == "Expert" and inc.assigned_expert_id == user.id):
        raise HTTPException(status_code=403, detail="Not authorized to resolve this case")
    if inc.status == "Resolved":
        raise HTTPException(status_code=400, detail="Case is already marked Resolved.")

    inc.status = "Resolved"
    db.add(AuditLog(incident_id=inc.id, action=f"{user.name} marked the case as Resolved."))
    db.commit()
    return {"status": "Success"}


@router.post("/cases/{case_id}/findings")
def add_case_finding(
    case_id: int,
    req: FindingCreateRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    inc = db.query(Incident).filter(Incident.id == case_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Case not found")
    if user.role != "Admin" and not (user.role == "Expert" and inc.assigned_expert_id == user.id):
        raise HTTPException(status_code=403, detail="Only team specialists or admins can log findings")

    sev = req.severity if req.severity in VALID_SEVERITIES else "Medium"
    finding = Finding(
        incident_id=inc.id,
        author_id=user.id,
        title=req.title.strip(),
        severity=sev,
        affected_asset=req.affected_asset.strip() if req.affected_asset else inc.target_scope,
        description=req.description.strip(),
        recommendation=req.recommendation.strip(),
        status="Open",
    )
    db.add(finding)
    db.add(AuditLog(incident_id=inc.id, action=f"Logged {sev} finding: '{finding.title}'."))
    db.commit()
    db.refresh(finding)

    all_findings = db.query(Finding).filter(Finding.incident_id == inc.id).all()
    return {
        "status": "Success",
        "finding": _serialize_findings([finding])[0],
        "security_score": calculate_security_score(all_findings),
    }


@router.patch("/findings/{finding_id}")
def update_finding_status(
    finding_id: int,
    req: FindingUpdateRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")
    inc = db.query(Incident).filter(Incident.id == finding.incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Case not found")

    is_allowed = (
        user.role == "Admin"
        or (user.role == "Expert" and inc.assigned_expert_id == user.id)
        or (user.role == "Victim" and inc.reporter_id == user.id and req.status == "Fixed")
    )
    if not is_allowed:
        raise HTTPException(status_code=403, detail="Not authorized to update this finding")

    if req.status not in ("Open", "Fixed", "Verified"):
        raise HTTPException(status_code=400, detail="Status must be Open, Fixed, or Verified")

    finding.status = req.status
    db.add(AuditLog(incident_id=inc.id, action=f"{user.name} marked finding '{finding.title}' as {req.status}."))
    db.commit()
    all_findings = db.query(Finding).filter(Finding.incident_id == inc.id).all()
    return {"status": "Success", "security_score": calculate_security_score(all_findings)}


@router.get("/evidence/{ev_id}/decrypt")
def decrypt_evidence(ev_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    ev = db.query(Evidence).filter(Evidence.id == ev_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evidence not found")

    inc = db.query(Incident).filter(Incident.id == ev.incident_id).first()
    is_authorized = (
        user.role == "Admin"
        or (inc and user.role == "Victim" and inc.reporter_id == user.id)
        or (inc and user.role == "Expert" and inc.assigned_expert_id == user.id)
    )
    if not is_authorized:
        raise HTTPException(status_code=403, detail="Not authorized to view this file")

    return {
        "id": ev.id,
        "file_name": ev.file_name,
        "sha256_hash": ev.sha256_hash,
        "decrypted_content": ev.encrypted_evidence,
    }
