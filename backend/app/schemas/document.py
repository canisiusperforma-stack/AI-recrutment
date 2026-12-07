"""Schémas des documents."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from ..core.constants import DocumentType


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    type: DocumentType
    mime_type: str
    size: int
    version: int
    is_primary: bool
    checksum: str
    url: str = ""
    created_at: datetime


class DocumentList(BaseModel):
    items: list[DocumentOut]
    total: int
