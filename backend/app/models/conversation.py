"""Collection MongoDB `conversations`."""

from datetime import datetime
from typing import ClassVar

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import IndexModel

from . import utcnow


class Conversation(Document):
    participants: list[PydanticObjectId]
    participant_key: Indexed(str, unique=True)  # type: ignore[valid-type]
    type: str = "PRIVATE"
    created_by: PydanticObjectId
    last_message_text: str | None = None
    last_message_at: datetime | None = None
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "conversations"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("participants", 1), ("updated_at", -1)]),
        ]
