"""Collection MongoDB `candidates` (profil associé à un compte candidat)."""

from datetime import datetime

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field

from . import utcnow


class Candidate(Document):
    user_id: Indexed(PydanticObjectId, unique=True)  # type: ignore[valid-type]
    company_id: PydanticObjectId | None = None
    first_name: str
    last_name: str
    phone: str | None = None
    location: str | None = None
    headline: str | None = None
    summary: str | None = None
    skills: list[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "candidates"
