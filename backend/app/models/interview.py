"""Collection MongoDB `interviews` — entretiens liés aux candidatures."""

from datetime import datetime

from beanie import Document as BeanieDocument
from beanie import PydanticObjectId
from pydantic import Field

from . import utcnow


class Interview(BeanieDocument):
    application_id: PydanticObjectId
    job_id: PydanticObjectId
    candidate_id: PydanticObjectId
    recruiter_id: PydanticObjectId
    type: str = "VIDEO"  # VIDEO | PHONE | ONSITE
    scheduled_at: datetime
    duration_min: int = 45
    location: str | None = None
    status: str = "SCHEDULED"  # SCHEDULED | COMPLETED | CANCELLED
    notes: str | None = None
    created_at: datetime = Field(default_factory=utcnow)
