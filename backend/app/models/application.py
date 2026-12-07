"""Collection MongoDB `applications` — candidatures et historique."""

from datetime import datetime
from typing import ClassVar

from beanie import Document as BeanieDocument
from beanie import PydanticObjectId
from pydantic import BaseModel, Field
from pymongo import IndexModel

from ..core.constants import ApplicationStatus
from . import utcnow


class TimelineEvent(BaseModel):
    at: datetime
    status: ApplicationStatus
    actor_id: str
    note: str | None = None


class InternalComment(BaseModel):
    author_id: str
    text: str
    at: datetime


class Application(BeanieDocument):
    job_id: PydanticObjectId
    candidate_id: PydanticObjectId
    recruiter_id: PydanticObjectId | None = None
    status: ApplicationStatus = ApplicationStatus.SUBMITTED

    cv_document_id: PydanticObjectId
    cover_letter_document_id: PydanticObjectId | None = None
    cover_letter_text: str | None = None
    additional_document_ids: list[PydanticObjectId] = Field(default_factory=list)

    source: str = "PORTAL"
    ai_score: float | None = None
    ai_status: str = "PENDING"  # PENDING | PROCESSING | DONE | FAILED
    ai_explanation: dict = Field(default_factory=dict)
    timeline: list[TimelineEvent] = Field(default_factory=list)
    comments: list[InternalComment] = Field(default_factory=list)

    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "applications"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("job_id", 1), ("candidate_id", 1)], unique=True),
            IndexModel([("candidate_id", 1), ("created_at", -1)]),
            IndexModel([("job_id", 1), ("status", 1)]),
            IndexModel([("recruiter_id", 1), ("created_at", -1)]),
        ]
