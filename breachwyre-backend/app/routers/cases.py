"""Service requests, scope enforcement, findings, and tamper-evident evidence routes."""

import os
from typing import List
from fastapi import APIRouter, BackgroundTasks, Depends, File, Header, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session, selectinload

from app.core.security import (
    can_access_case,
    extract_bearer_token,
    get_current_user,
    normalize_role,
    require_roles,
)
from app.models.database import (
    ActivityLog,
    Attachment,
    Finding,
    ScopeAttestation,
    ServiceRequest,
    User,
    get_db,
)
from app.schemas.schemas import (
    CaseAssignRequest,
    CaseCreateRequest,
    CaseStageUpdateRequest,
    FindingCreateRequest,
    FindingUpdateRequest,
)
from app.services.audit import record_audit_event
from app.services.scope import assert_scope_authorized
from app.services.storage import (
    decode_evidence_payload,
    render_attachment_preview_data,
    store_evidence_bytes,
    verify_attachment_integrity,
)
from app.services.triage import (
    calculate_security_score,
    classify_request,
    match_team_specialist,
    scan_attachment_background,
)

router = APIRouter(prefix="/api", tags=["Cases, Findings & Evidence"])

VALID_STAGES = {"Submitted", "Triaged", "In Progress", "Verification", "Resolved"}
ACTIVE_ASSESSMENT_STAGES = {"Triaged", "In Progress", "Verification"}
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
        "scope_attestation_id": req_obj.scope_attestation_id,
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
                "mime_type": a.mime_type,
                "byte_size": a.byte_size,
                "sha256_hash": a.sha256_hash,
                "redaction_count": a.redaction_count,
                "redaction_summary": a.redaction_summary,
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
        selectinload(ServiceRequest.scope_attestation),
        selectinload(ServiceRequest.findings),
        selectinload(ServiceRequest.attachments),
        selectinload(ServiceRequest.activity_logs),
    )


def _persist_attachment(
    db: Session,
    *,
    case_id: int,
    actor: User,
    file_name: str,
    raw_bytes: bytes,
    mime_type: str | None,
    request: Request | None = None,
) -> Attachment:
    safe_name = os.path.basename(file_name or "attachment.txt") or "attachment.txt"
    stored = store_evidence_bytes(raw_bytes, safe_name, mime_type)

    att = Attachment(
        request_id=case_id,
        uploaded_by_id=actor.id,
        file_name=safe_name,
        mime_type=stored.mime_type,
        byte_size=stored.byte_size,
        sha256_hash=stored.sha256_hash,
        storage_key=stored.storage_key,
        redaction_count=stored.redaction_count,
        redaction_summary=stored.redaction_summary,
        content_data="",  # Metadata only in SQL; bytes live in isolated object storage
        scan_status="Scanning...",
    )
    db.add(att)
    db.flush()

    db.add(
        ActivityLog(
            request_id=case_id,
            actor_name=actor.name,
            action=f"Uploaded '{safe_name}' (SHA-256 recorded; {stored.redaction_summary}).",
        )
    )
    record_audit_event(
        db,
        action="evidence.uploaded",
        resource_type="attachment",
        resource_id=att.id,
        actor=actor,
        request=request,
        details={
            "case_id": case_id,
            "file_name": safe_name,
            "sha256_hash": stored.sha256_hash,
            "byte_size": stored.byte_size,
            "redaction_count": stored.redaction_count,
        },
    )
    return att


@router.post("/cases")
def create_service_case(
    req: CaseCreateRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    client = get_current_user(extract_bearer_token(authorization), db)
    require_roles(client, {"requester", "admin"}, "Only requesters or admins can create cases.")

    scope = db.query(ScopeAttestation).filter(ScopeAttestation.id == req.scope_attestation_id).first()
    assert_scope_authorized(scope, client, req.target_scope, require_owner=True)

    category, severity, triage_note = classify_request(req.service_type, req.description)
    specialist = match_team_specialist(db, category)

    case_title = req.title.strip() if req.title and req.title.strip() else f"{req.service_type}: {category}"

    new_case = ServiceRequest(
        client_id=client.id,
        specialist_id=specialist.id if specialist else None,
        scope_attestation_id=scope.id,
        title=case_title,
        service_type=req.service_type,
        target_scope=req.target_scope.strip(),
        category=category,
        severity=severity,
        status="Triaged" if specialist else "Submitted",
        description=req.description.strip(),
        triage_note=triage_note,
    )
    db.add(new_case)
    db.flush()

    db.add(
        ActivityLog(
            request_id=new_case.id,
            actor_name=client.name,
            action=f"Submitted request ({req.service_type}) under approved scope #{scope.id}.",
        )
    )
    record_audit_event(
        db,
        action="case.created",
        resource_type="case",
        resource_id=new_case.id,
        actor=client,
        request=request,
        details={"scope_id": scope.id, "target_scope": new_case.target_scope, "service_type": req.service_type},
    )

    attachment_id = None
    if req.evidenceContent and req.evidenceContent.strip():
        raw_bytes, mime_type = decode_evidence_payload(req.evidenceContent)
        att = _persist_attachment(
            db,
            case_id=new_case.id,
            actor=client,
            file_name=req.fileName or "attachment.txt",
            raw_bytes=raw_bytes,
            mime_type=mime_type,
            request=request,
        )
        attachment_id = att.id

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
    require_roles(user, {"requester", "responder", "admin"}, "Access restricted to case participants.")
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
    role = require_roles(user, {"responder", "admin", "auditor"}, "Responder, Admin, or Auditor access required.")
    query = _load_case_query(db)
    if role == "responder":
        query = query.filter(ServiceRequest.specialist_id == user.id)
    cases = query.order_by(ServiceRequest.created_at.desc()).all()
    return [_serialize_case(c, include_client=True) for c in cases]


@router.get("/cases/{case_id}")
def get_case_detail(case_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    case = _load_case_query(db).filter(ServiceRequest.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if not can_access_case(user, case, write=False):
        raise HTTPException(status_code=403, detail="Not authorized to access this case.")
    include_client = normalize_role(user.role) in ("admin", "responder", "auditor")
    return _serialize_case(case, include_client=include_client)


@router.patch("/cases/{case_id}/stage")
def update_case_stage(
    case_id: int,
    req: CaseStageUpdateRequest,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    require_roles(user, {"admin", "responder"}, "Only assigned responders or admins can update case stage.")
    case = _load_case_query(db).filter(ServiceRequest.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if not can_access_case(user, case, write=True):
        raise HTTPException(status_code=403, detail="Only the assigned responder or admin can update stage.")
    if req.status not in VALID_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid stage. Choose from: {', '.join(sorted(VALID_STAGES))}")

    if req.status in ACTIVE_ASSESSMENT_STAGES:
        assert_scope_authorized(case.scope_attestation, user, case.target_scope or "", require_owner=False)

    old_stage = case.status
    case.status = req.status
    note_suffix = f" ({req.note.strip()})" if req.note else ""
    db.add(
        ActivityLog(
            request_id=case.id,
            actor_name=user.name,
            action=f"Updated stage to '{req.status}'{note_suffix}.",
        )
    )
    record_audit_event(
        db,
        action="case.stage_updated",
        resource_type="case",
        resource_id=case.id,
        actor=user,
        request=request,
        details={"from": old_stage, "to": req.status},
    )
    db.commit()
    loaded = _load_case_query(db).filter(ServiceRequest.id == case.id).first()
    return {"status": "Success", "case": _serialize_case(loaded, include_client=True)}


@router.post("/cases/{case_id}/assign")
def assign_case_specialist(
    case_id: int,
    req: CaseAssignRequest,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    require_roles(user, {"admin"}, "Admin access required.")
    case = db.query(ServiceRequest).filter(ServiceRequest.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    specialist = (
        db.query(User)
        .filter(User.id == req.specialist_id, User.role.in_(["responder", "Specialist"]), User.is_approved == True)
        .first()
    )
    if not specialist:
        raise HTTPException(status_code=404, detail="Approved responder not found")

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
    record_audit_event(
        db,
        action="case.assigned",
        resource_type="case",
        resource_id=case.id,
        actor=user,
        request=request,
        details={"responder_id": specialist.id},
    )
    db.commit()
    return {"status": "Success", "assigned_to": specialist.name}


@router.post("/cases/{case_id}/findings")
def add_case_finding(
    case_id: int,
    req: FindingCreateRequest,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    require_roles(user, {"admin", "responder"}, "Only assigned responders or admins can log findings.")
    case = db.query(ServiceRequest).filter(ServiceRequest.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if not can_access_case(user, case, write=True):
        raise HTTPException(status_code=403, detail="Only assigned responders or admins can log findings.")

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
    db.flush()
    db.add(
        ActivityLog(
            request_id=case.id,
            actor_name=user.name,
            action=f"Logged {sev} finding: '{finding.title}'.",
        )
    )
    record_audit_event(
        db,
        action="finding.created",
        resource_type="finding",
        resource_id=finding.id,
        actor=user,
        request=request,
        details={"case_id": case.id, "severity": sev},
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
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    role = normalize_role(user.role)
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")
    case = db.query(ServiceRequest).filter(ServiceRequest.id == finding.request_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    is_allowed = (
        role == "admin"
        or (role == "responder" and case.specialist_id == user.id)
        or (role == "requester" and case.client_id == user.id and req.status == "Fixed")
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
    record_audit_event(
        db,
        action="finding.status_updated",
        resource_type="finding",
        resource_id=finding.id,
        actor=user,
        request=request,
        details={"case_id": case.id, "status": req.status},
    )
    db.commit()
    all_findings = db.query(Finding).filter(Finding.request_id == case.id).all()
    return {"status": "Success", "security_score": calculate_security_score(all_findings)}


@router.post("/cases/{case_id}/attachments")
async def upload_case_attachment(
    case_id: int,
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    case = db.query(ServiceRequest).filter(ServiceRequest.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if not can_access_case(user, case, write=True):
        raise HTTPException(status_code=403, detail="Not authorized to upload evidence to this case.")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    att = _persist_attachment(
        db,
        case_id=case.id,
        actor=user,
        file_name=file.filename or "evidence.txt",
        raw_bytes=raw_bytes,
        mime_type=file.content_type,
        request=request,
    )
    db.commit()
    db.refresh(att)
    background_tasks.add_task(scan_attachment_background, att.id)

    return {
        "id": att.id,
        "request_id": att.request_id,
        "file_name": att.file_name,
        "mime_type": att.mime_type,
        "byte_size": att.byte_size,
        "sha256_hash": att.sha256_hash,
        "redaction_count": att.redaction_count,
        "redaction_summary": att.redaction_summary,
        "scan_status": att.scan_status,
    }


@router.get("/attachments/{att_id}")
def view_attachment(att_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    att = db.query(Attachment).filter(Attachment.id == att_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found")

    case = db.query(ServiceRequest).filter(ServiceRequest.id == att.request_id).first()
    if not can_access_case(user, case, write=False):
        raise HTTPException(status_code=403, detail="Not authorized to view this attachment.")

    try:
        preview_data = render_attachment_preview_data(att)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Evidence object missing from storage.")

    return {
        "id": att.id,
        "file_name": att.file_name,
        "mime_type": att.mime_type,
        "byte_size": att.byte_size,
        "sha256_hash": att.sha256_hash,
        "redaction_count": att.redaction_count,
        "redaction_summary": att.redaction_summary,
        "content_data": preview_data,
    }


def _run_attachment_verification(att_id: int, request: Request, authorization: str, db: Session) -> dict:
    user = get_current_user(extract_bearer_token(authorization), db)
    att = db.query(Attachment).filter(Attachment.id == att_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found")

    case = db.query(ServiceRequest).filter(ServiceRequest.id == att.request_id).first()
    if not can_access_case(user, case, write=False):
        raise HTTPException(status_code=403, detail="Not authorized to verify this attachment.")

    result = verify_attachment_integrity(att)
    record_audit_event(
        db,
        action="evidence.verified" if result["integrity_valid"] else "evidence.tamper_detected",
        resource_type="attachment",
        resource_id=att.id,
        actor=user,
        request=request,
        details=result,
        commit=True,
    )
    return result


@router.post("/attachments/{att_id}/verify")
def verify_attachment_post(
    att_id: int,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    return _run_attachment_verification(att_id, request, authorization, db)


@router.get("/attachments/{att_id}/verify")
def verify_attachment_get(
    att_id: int,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    return _run_attachment_verification(att_id, request, authorization, db)
