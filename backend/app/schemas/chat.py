"""Schémas du chatbot IA."""

from typing import Any

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    pending_action: dict[str, Any] | None = None
    confirm: bool = False


class ChatResponse(BaseModel):
    reply: str
    sources: list[dict[str, Any]] = []
    actions: list[dict[str, Any]] = []
    pending_action: dict[str, Any] | None = None
