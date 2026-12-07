"""Pydantic request and response schemas."""

from typing import Optional
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class VerifyEmailRequest(BaseModel):
    email: str
    otp: str


class IncidentRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=160)
    description: str = Field(..., min_length=5, max_length=5000)
    fileName: Optional[str] = Field("notes.txt", max_length=255)
    evidenceContent: Optional[str] = Field("", max_length=15_000_000)
    service_type: str = Field("Incident Triage", max_length=80)
    target_scope: Optional[str] = Field(None, max_length=255)


class CaseStageUpdateRequest(BaseModel):
    status: str = Field(..., max_length=40)
    note: Optional[str] = Field(None, max_length=500)


class CaseAssignRequest(BaseModel):
    expert_id: int


class FindingCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    severity: str = Field("Medium", max_length=20)
    affected_asset: Optional[str] = Field(None, max_length=200)
    description: str = Field(..., min_length=5, max_length=3000)
    recommendation: str = Field(..., min_length=5, max_length=3000)


class FindingUpdateRequest(BaseModel):
    status: str = Field(..., max_length=20)


class AwarenessSubmitRequest(BaseModel):
    module_id: str = Field(..., max_length=60)
    selected_option: int = Field(..., ge=0, le=10)
    session_key: Optional[str] = Field(None, max_length=80)


class AdminCreateExpertRequest(BaseModel):
    name: str
    email: str
    password: Optional[str] = "ExpertSecure#2026!"
    expertise: str
    team_title: Optional[str] = "Security Specialist"
    background: Optional[str] = "Breachwyre Team Specialist"
    country: Optional[str] = "Pakistan"
    portfolio_url: Optional[str] = None
    profile_picture: Optional[str] = None
    is_verified: Optional[bool] = True


class AdminUpdateExpertRequest(BaseModel):
    name: Optional[str] = None
    expertise: Optional[str] = None
    team_title: Optional[str] = None
    background: Optional[str] = None
    country: Optional[str] = None
    portfolio_url: Optional[str] = None
    profile_picture: Optional[str] = None
    is_verified: Optional[bool] = None


class ContactRequest(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=100)
    message: str = Field(..., max_length=2000)
