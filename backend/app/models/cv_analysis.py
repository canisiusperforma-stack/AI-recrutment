"""Collection `cv_analyses` — extraction structurée des CV."""

from datetime import datetime
from typing import Any, ClassVar

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import IndexModel

from . import utcnow


class CVAnalysis(Document):
    document_id: Indexed(PydanticObjectId, unique=True)  # type: ignore[valid-type]
    candidate_id: PydanticObjectId
    status: str = "PENDING"  # PENDING | PROCESSING | DONE | FAILED | NEEDS_REVIEW
    source_filename: str = ""
    source_mime_type: str = ""
    extracted_text: str = ""
    extracted: dict[str, Any] = Field(default_factory=dict)
    validated: dict[str, Any] | None = None
    validated_by: PydanticObjectId | None = None
    validated_at: datetime | None = None
    error: str | None = None
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "cv_analyses"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("candidate_id", 1), ("created_at", -1)]),
        ]
