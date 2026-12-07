"""Schémas IA : extraction CV et matching."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ExtractedProfile(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    phone: str | None = None
    skills: list[str] = Field(default_factory=list)
    education: list[str] = Field(default_factory=list)
    degrees: list[str] = Field(default_factory=list)
    experiences: list[str] = Field(default_factory=list)
    languages: list[str] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)


class CVAnalysisOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    document_id: str
    candidate_id: str
    status: str
    source_filename: str
    source_mime_type: str
    extracted_text_preview: str = ""
    extracted: ExtractedProfile
    validated: ExtractedProfile | None = None
    validated_by: str | None = None
    validated_at: datetime | None = None
    error: str | None = None
    created_at: datetime
    updated_at: datetime


class CVValidationRequest(BaseModel):
    validated: ExtractedProfile


class MatchRequest(BaseModel):
    application_id: str


class MatchExplanation(BaseModel):
    score: float
    recommendation: str
    matched_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    matched_experience: list[str] = Field(default_factory=list)
    matched_education: list[str] = Field(default_factory=list)
    matched_certifications: list[str] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    gaps: list[str] = Field(default_factory=list)
    summary: str = ""


class MatchResultOut(BaseModel):
    application_id: str
    status: str
    score: float | None = None
    explanation: MatchExplanation | None = None
