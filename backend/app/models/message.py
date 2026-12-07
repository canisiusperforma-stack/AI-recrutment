"""Collection MongoDB `messages`."""

from datetime import datetime
from typing import ClassVar

from beanie import Document, PydanticObjectId
from pydantic import BaseModel, Field
from pymongo import IndexModel

from . import utcnow


class Attachment(BaseModel):
    document_id: str
    filename: str
    mime_type: str
    size: int


class Reaction(BaseModel):
    user_id: str
    emoji: str


class Message(Document):
    conversation_id: PydanticObjectId
    sender_id: PydanticObjectId
    body: str = ""
    type: str = "TEXT"  # TEXT | FILE | SYSTEM
    attachments: list[Attachment] = Field(default_factory=list)
    reply_to_id: PydanticObjectId | None = None
    reactions: list[Reaction] = Field(default_factory=list)
    delivered_to: list[str] = Field(default_factory=list)
    read_by: list[str] = Field(default_factory=list)
    edited_at: datetime | None = None
    deleted_at: datetime | None = None
    created_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "messages"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("conversation_id", 1), ("created_at", -1)]),
            IndexModel([("sender_id", 1)]),
        ]
