"""Collection MongoDB `calls` — historique des appels audio/vidéo."""

from datetime import datetime

from beanie import Document, PydanticObjectId
from pydantic import Field

from . import utcnow


class Call(Document):
    conversation_id: PydanticObjectId
    caller_id: PydanticObjectId
    callee_ids: list[PydanticObjectId]
    type: str = "AUDIO"  # AUDIO | VIDEO
    status: str = "RINGING"  # RINGING | ACCEPTED | REJECTED | MISSED | ENDED
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_seconds: int | None = None
    created_at: datetime = Field(default_factory=utcnow)
