"""Schémas des conversations."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ConversationCreate(BaseModel):
    participant_id: str


class ParticipantOut(BaseModel):
    id: str
    email: str
    role: str
    name: str
    avatar_url: str | None = None


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    participants: list[ParticipantOut]
    last_message_text: str | None = None
    last_message_at: datetime | None = None
    unread_count: int = 0
    created_at: datetime
    updated_at: datetime


class ConversationList(BaseModel):
    items: list[ConversationOut]
    total: int
