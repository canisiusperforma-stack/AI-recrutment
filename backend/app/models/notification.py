"""Collection MongoDB `notifications` — événements candidatures/statuts."""

from datetime import datetime

from beanie import Document as BeanieDocument
from beanie import PydanticObjectId
from pydantic import Field

from . import utcnow


class Notification(BeanieDocument):
    user_id: PydanticObjectId
    type: str
    title: str
    body: str
    data: dict = Field(default_factory=dict)
    channel: str = "IN_APP"
    read_at: datetime | None = None
    created_at: datetime = Field(default_factory=utcnow)
    expires_at: datetime | None = None
