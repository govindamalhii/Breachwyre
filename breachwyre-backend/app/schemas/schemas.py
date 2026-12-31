"""Pydantic request and validation schemas."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180)
    password: str = Field(..., min_length=8, max_length=128)
    role: str = Field("requester", max_length=24)
    specialty: Optional[str] = Field(None, max_length=140)
    bio: Optional[str] = Field(None, max_length=1000)


class LoginRequest(BaseModel):
    email: str
    password: str


class ScopeAttestationCreateRequest(BaseModel):
    target_identifier: str = Field(..., min_length=2, max_length=255)
    allowed_domains: List[str] = Field(default_factory=list, max_length=50)
    allowed_ips: List[str] = Field(default_factory=list, max_length=50)
    ownership_proof_note: str = Field(..., min_length=8, max_length=2000)
    attested_by_requester: bool = Field(...)
    expires_at: datetime


class CaseCreateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=180)
    description: str = Field(..., min_length=5, max_length=5000)
    service_type: str = Field("Incident Triage", max_length=80)
    target_scope: str = Field(..., min_length=2, max_length=255)
    scope_attestation_id: int = Field(..., gt=0)
    fileName: Optional[str] = Field(None, max_length=255)
    evidenceContent: Optional[str] = Field("", max_length=8_000_000)


class CaseStageUpdateRequest(BaseModel):
    status: str = Field(..., max_length=32)
    note: Optional[str] = Field(None, max_length=500)


class CaseAssignRequest(BaseModel):
    specialist_id: int = Field(..., gt=0)


class FindingCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    severity: str = Field("Medium", max_length=20)
    affected_asset: Optional[str] = Field(None, max_length=200)
    description: str = Field(..., min_length=5, max_length=3000)
    recommendation: str = Field(..., min_length=5, max_length=3000)


class FindingUpdateRequest(BaseModel):
    status: str = Field(..., max_length=20)


class ChatMessageCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=2_000_000)
    message_type: str = Field("text", max_length=16)


class AwarenessSubmitRequest(BaseModel):
    module_id: str = Field(..., max_length=60)
    selected_option: int = Field(..., ge=0, le=10)
    session_key: Optional[str] = Field(None, max_length=80)


class TeamMemberCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180)
    password: Optional[str] = "TeamMember#2026!"
    role: Optional[str] = Field("responder", max_length=24)  # responder | auditor
    specialty: str = Field(..., min_length=2, max_length=140)
    title: Optional[str] = Field("Security Responder", max_length=120)
    bio: Optional[str] = Field("Breachwyre Security Team", max_length=1000)
    is_approved: Optional[bool] = True


class TeamMemberUpdateRequest(BaseModel):
    name: Optional[str] = None
    specialty: Optional[str] = None
    title: Optional[str] = None
    bio: Optional[str] = None
    is_approved: Optional[bool] = None


class ContactRequest(BaseModel):
    name: str = Field(..., max_length=120)
    email: str = Field(..., max_length=180)
    message: str = Field(..., max_length=2000)


class GuideAskRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    language: Optional[str] = Field(None, max_length=8)
