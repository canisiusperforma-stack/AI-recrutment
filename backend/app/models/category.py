"""Collection MongoDB `categories` — référentiel des métiers."""

from datetime import datetime

from beanie import Document, Indexed
from pydantic import Field

from . import utcnow


class Category(Document):
    name: Indexed(str, unique=True)  # type: ignore[valid-type]
    slug: Indexed(str, unique=True)  # type: ignore[valid-type]
    description: str | None = None
    active: bool = True
    created_at: datetime = Field(default_factory=utcnow)
