"""Collection MongoDB `saved_jobs` — offres sauvegardées par les candidats."""

from datetime import datetime
from typing import ClassVar

from beanie import Document, PydanticObjectId
from pydantic import Field
from pymongo import IndexModel

from . import utcnow


class SavedJob(Document):
    user_id: PydanticObjectId
    job_id: PydanticObjectId
    created_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "saved_jobs"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("user_id", 1), ("job_id", 1)], unique=True),
        ]
