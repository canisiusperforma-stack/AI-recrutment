"""Schémas des messages."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AttachmentOut(BaseModel):
    document_id: str
    filename: str
    mime_type: str
    size: int


class ReactionOut(BaseModel):
    user_id: str
    emoji: str


class MessageCreate(BaseModel):
    body: str = Field(default="", max_length=5000)
    reply_to_id: str | None = None
    attachment_document_ids: list[str] = Field(default_factory=list)


class MessageEdit(BaseModel):
    body: str = Field(min_length=1, max_length=5000)


class ReactionRequest(BaseModel):
    emoji: str = Field(min_length=1, max_length=16)


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    conversation_id: str
    sender_id: str
    sender_name: str = ""
    body: str
    type: str
    attachments: list[AttachmentOut]
    reply_to_id: str | None = None
    reactions: list[ReactionOut]
    delivered_to: list[str]
    read_by: list[str]
    edited_at: datetime | None = None
    deleted_at: datetime | None = None
    created_at: datetime


class MessageList(BaseModel):
    items: list[MessageOut]
    total: int
    page: int
    page_size: int
