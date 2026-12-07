"""Schémas des candidatures, entretiens et notifications."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from ..core.constants import ApplicationStatus


class ApplicationCreate(BaseModel):
    job_id: str
    cv_document_id: str
    cover_letter_document_id: str | None = None
    cover_letter_text: str | None = Field(default=None, max_length=3000)
    additional_document_ids: list[str] = Field(default_factory=list)


class StatusChangeRequest(BaseModel):
    status: ApplicationStatus
    note: str | None = Field(default=None, max_length=500)


class CommentRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


class TimelineOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    at: datetime
    status: ApplicationStatus
    actor_id: str
    note: str | None = None


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    author_id: str
    text: str
    at: datetime


class ApplicationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    job_id: str
    job_title: str = ""
    company_name: str = ""
    candidate_id: str
    candidate_name: str = ""
    candidate_email: str = ""
    recruiter_id: str | None
    status: ApplicationStatus
    cv_document_id: str
    cover_letter_document_id: str | None
    cover_letter_text: str | None
    additional_document_ids: list[str]
    ai_score: float | None
    ai_status: str = "PENDING"
    ai_explanation: dict = Field(default_factory=dict)
    timeline: list[TimelineOut]
    comments: list[CommentOut]
    created_at: datetime
    updated_at: datetime


class ApplicationList(BaseModel):
    items: list[ApplicationOut]
    total: int
    page: int
    page_size: int
    pages: int


class InterviewCreate(BaseModel):
    application_id: str
    type: str = "VIDEO"
    scheduled_at: datetime
    duration_min: int = Field(default=45, ge=15, le=240)
    location: str | None = None


class InterviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    application_id: str
    job_id: str
    candidate_id: str
    recruiter_id: str
    type: str
    scheduled_at: datetime
    duration_min: int
    location: str | None
    status: str
    notes: str | None
