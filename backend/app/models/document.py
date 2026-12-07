"""Collection MongoDB `documents` — fichiers privés (CV, lettres, pièces jointes)."""

from datetime import datetime
from typing import ClassVar

from beanie import Document as BeanieDocument
from beanie import Indexed, PydanticObjectId
from pydantic import Field
from pymongo import IndexModel

from ..core.constants import DocumentType
from . import utcnow


class Document(BeanieDocument):
    owner_id: PydanticObjectId
    owner_type: str = "CANDIDATE"
    type: DocumentType
    filename: str
    mime_type: str
    size: int
    checksum: str
    file_key: Indexed(str, unique=True)  # type: ignore[valid-type]
    version: int = 1
    is_primary: bool = False
    visibility: str = "PRIVATE"
    deleted_at: datetime | None = None
    extracted_text_ref: str | None = None  # préparatoire au pipeline RAG
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "documents"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("owner_id", 1), ("type", 1), ("created_at", -1)]),
            IndexModel([("checksum", 1)]),
        ]
