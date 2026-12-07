"""Collection MongoDB `departments` — organigramme."""

from datetime import datetime
from typing import ClassVar

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import IndexModel

from . import utcnow


class Department(Document):
    name: str
    slug: Indexed(str, unique=True)  # type: ignore[valid-type]
    company_id: PydanticObjectId | None = None
    parent_id: PydanticObjectId | None = None
    head_id: PydanticObjectId | None = None
    description: str | None = None
    created_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "departments"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("company_id", 1), ("name", 1)]),
            IndexModel([("parent_id", 1)]),
        ]
