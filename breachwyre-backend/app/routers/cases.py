"""Service requests, pentest findings, attachment inspection, and case lifecycle routes."""

import hashlib
import os
from typing import List
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException
from sqlalchemy.orm import Session, selectinload

from app.core.security import extract_bearer_token, get_current_user
from app.models.database import ActivityLog, Attachment, Finding, ServiceRequest, User, get_db
from app.schemas.schemas import (
    CaseAssignRequest,
    CaseCreateRequest,
    CaseStageUpdateRequest,
    FindingCreateRequest,
    FindingUpdateRequest,
)
from app.services.triage import (
    calculate_security_score,
    classify_request,
    match_team_specialist,
    scan_attachment_background,
)

router = APIRouter(prefix="/api", tags=["Cases & Findings"])

VALID_STAGES = {"Submitted", "Triaged", "In Progress", "Verification", "Resolved"}
VALID_SEVERITIES = {"Critical", "High", "Medium", "Low", "Info"}


def _serialize_findings(findings: List[Finding]) -> List[dict]:
    return [
        {
            "id": f.id,
            "request_id": f.request_id,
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


def _serialize_case(req_obj: ServiceRequest, include_client: bool = False) -> dict:
    data = {
        "id": req_obj.id,
        "title": req_obj.title,
        "description": req_obj.description,
        "category": req_obj.category,
        "service_type": req_obj.service_type,
        "target_scope": req_obj.target_scope,
        "severity": req_obj.severity,
        "status": req_obj.status,
        "triage_note": req_obj.triage_note,
        "security_score": calculate_security_score(req_obj.findings),
        "createdAt": req_obj.created_at.isoformat() + "Z",
        "specialist": {
            "id": req_obj.specialist.id,
            "name": req_obj.specialist.name,
            "specialty": req_obj.specialist.specialty,
            "title": req_obj.specialist.title,
        }
        if req_obj.specialist
        else None,
        "attachments": [
            {
                "id": a.id,
                "file_name": a.file_name,
                "sha256_hash": a.sha256_hash,
                "scan_status": a.scan_status,
                "scan_report": a.scan_report,
            }
            for a in req_obj.attachments
        ],
        "findings": _serialize_findings(req_obj.findings),
        "activity_logs": [
            {
                "actor": log.actor_name,
                "action": log.action,
                "timestamp": log.created_at.isoformat() + "Z",
            }
            for log in req_obj.activity_logs
        ],
    }
    if include_client:
        data["client"] = (
            {"id": req_obj.client.id, "name": req_obj.client.name, "email": req_obj.client.email}
            if req_obj.client
            else None
        )
    return data


def _load_case_query(db: Session):
    return db.query(ServiceRequest).options(
        selectinload(ServiceRequest.client),
        selectinload(ServiceRequest.specialist),
        selectinload(ServiceRequest.findings),
        selectinload(ServiceRequest.attachments),
        selectinload(ServiceRequest.activity_logs),
    )


@router.post("/cases")
def create_service_case(
    req: CaseCreateRequest,
    background_tasks: BackgroundTasks,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    client = get_current_user(extract_bearer_token(authorization), db)
    category, severity, triage_note = classify_request(req.service_type, req.description)
    specialist = match_team_specialist(db, category)

    case_title = req.title.strip() if req.title and req.title.strip() else f"{req.service_type}: {category}"

    new_case = ServiceRequest(
        client_id=client.id,
        specialist_id=specialist.id if specialist else None,
        title=case_title,
        service_type=req.service_type,
        target_scope=req.target_scope.strip() if req.target_scope else None,
        category=category,
        severity=severity,
        status="Triaged" if specialist else "Submitted",
        description=req.description.strip(),
        triage_note=triage_note,
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)

    db.add(
        ActivityLog(
            request_id=new_case.id,
            actor_name=client.name,
            action=f"Submitted request ({req.service_type}).",
        )
    )

    has_attachment = bool(req.evidenceContent and len(req.evidenceContent.strip()) > 0)
    attachment_id = None
    if has_attachment:
        safe_name = os.path.basename(req.fileName or "attachment.txt") or "attachment.txt"
        digest = hashlib.sha256(req.evidenceContent.encode("utf-8", errors="ignore")).hexdigest()
        mime_type = None
        if req.evidenceContent.startswith("data:") and ";" in req.evidenceContent:
            mime_type = req.evidenceContent[5 : req.evidenceContent.index(";")]

        att = Attachment(
            request_id=new_case.id,
            file_name=safe_name,
            mime_type=mime_type,
            sha256_hash=digest,
            content_data=req.evidenceContent,
            scan_status="Scanning...",
        )
        db.add(att)
        db.commit()
        db.refresh(att)
        attachment_id = att.id
        db.add(
            ActivityLog(
                request_id=new_case.id,
                actor_name=client.name,
                action=f"Uploaded '{safe_name}' (SHA-256 checksum recorded).",
            )
        )

    if specialist:
        db.add(
            ActivityLog(
                request_id=new_case.id,
                actor_name="System",
                action=f"Assigned to {specialist.name} ({specialist.title or specialist.specialty}).",
            )
        )
    db.commit()

    if attachment_id:
        background_tasks.add_task(scan_attachment_background, attachment_id)

    loaded = _load_case_query(db).filter(ServiceRequest.id == new_case.id).first()
    return {"status": "Success", "request_id": new_case.id, "case": _serialize_case(loaded)}


@router.get("/cases/my")
def get_my_cases(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    cases = (
        _load_case_query(db)
        .filter(ServiceRequest.client_id == user.id)
        .order_by(ServiceRequest.created_at.desc())
        .all()
    )
    return [_serialize_case(c) for c in cases]


@router.get("/cases/assigned")
def get_assigned_cases(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role not in ("Specialist", "Admin"):
        raise HTTPException(status_code=403, detail="Team access required.")
    query = _load_case_query(db)
    if user.role == "Specialist":
        query = query.filter(ServiceRequest.specialist_id == user.id)
    cases = query.order_by(ServiceRequest.created_at.desc()).all()
    return [_serialize_case(c, include_client=True) for c in cases]


@router.patch("/cases/{case_id}/stage")
def update_case_stage(
    case_id: int,
    req: CaseStageUpdateRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    case = _load_case_query(db).filter(ServiceRequest.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if user.role != "Admin" and not (user.role == "Specialist" and case.specialist_id == user.id):
        raise HTTPException(status_code=403, detail="Only the assigned specialist or Team Lead can update stage.")
    if req.status not in VALID_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid stage. Choose from: {', '.join(sorted(VALID_STAGES))}")

    case.status = req.status
    note_suffix = f" ({req.note.strip()})" if req.note else ""
    db.add(
        ActivityLog(
            request_id=case.id,
            actor_name=user.name,
            action=f"Updated stage to '{req.status}'{note_suffix}.",
        )
    )
    db.commit()
    loaded = _load_case_query(db).filter(ServiceRequest.id == case.id).first()
    return {"status": "Success", "case": _serialize_case(loaded, include_client=True)}


@router.post("/cases/{case_id}/assign")
def assign_case_specialist(
    case_id: int,
    req: CaseAssignRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin":
        raise HTTPException(status_code=403, detail="Team Lead access required.")
    case = db.query(ServiceRequest).filter(ServiceRequest.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    specialist = db.query(User).filter(User.id == req.specialist_id, User.role == "Specialist").first()
    if not specialist:
        raise HTTPException(status_code=404, detail="Team specialist not found")

    case.specialist_id = specialist.id
    if case.status == "Submitted":
        case.status = "Triaged"
    db.add(
        ActivityLog(
            request_id=case.id,
            actor_name=user.name,
            action=f"Assigned case to {specialist.name}.",
        )
    )
    db.commit()
    return {"status": "Success", "assigned_to": specialist.name}


@router.post("/cases/{case_id}/findings")
def add_case_finding(
    case_id: int,
    req: FindingCreateRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    case = db.query(ServiceRequest).filter(ServiceRequest.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if user.role != "Admin" and not (user.role == "Specialist" and case.specialist_id == user.id):
        raise HTTPException(status_code=403, detail="Only team specialists or admins can log findings.")

    sev = req.severity if req.severity in VALID_SEVERITIES else "Medium"
    finding = Finding(
        request_id=case.id,
        author_id=user.id,
        title=req.title.strip(),
        severity=sev,
        affected_asset=req.affected_asset.strip() if req.affected_asset else case.target_scope,
        description=req.description.strip(),
        recommendation=req.recommendation.strip(),
        status="Open",
    )
    db.add(finding)
    db.add(
        ActivityLog(
            request_id=case.id,
            actor_name=user.name,
            action=f"Logged {sev} finding: '{finding.title}'.",
        )
    )
    db.commit()
    db.refresh(finding)

    all_findings = db.query(Finding).filter(Finding.request_id == case.id).all()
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
    case = db.query(ServiceRequest).filter(ServiceRequest.id == finding.request_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    is_allowed = (
        user.role == "Admin"
        or (user.role == "Specialist" and case.specialist_id == user.id)
        or (user.role == "Client" and case.client_id == user.id and req.status == "Fixed")
    )
    if not is_allowed:
        raise HTTPException(status_code=403, detail="Not authorized to update this finding.")

    if req.status not in ("Open", "Fixed", "Verified"):
        raise HTTPException(status_code=400, detail="Status must be Open, Fixed, or Verified.")

    finding.status = req.status
    db.add(
        ActivityLog(
            request_id=case.id,
            actor_name=user.name,
            action=f"Marked finding '{finding.title}' as {req.status}.",
        )
    )
    db.commit()
    all_findings = db.query(Finding).filter(Finding.request_id == case.id).all()
    return {"status": "Success", "security_score": calculate_security_score(all_findings)}


@router.get("/attachments/{att_id}")
def view_attachment(att_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    att = db.query(Attachment).filter(Attachment.id == att_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found")

    case = db.query(ServiceRequest).filter(ServiceRequest.id == att.request_id).first()
    is_authorized = (
        user.role == "Admin"
        or (case and user.role == "Client" and case.client_id == user.id)
        or (case and user.role == "Specialist" and case.specialist_id == user.id)
    )
    if not is_authorized:
        raise HTTPException(status_code=403, detail="Not authorized to view this attachment.")

    return {
        "id": att.id,
        "file_name": att.file_name,
        "sha256_hash": att.sha256_hash,
        "content_data": att.content_data,
    }
