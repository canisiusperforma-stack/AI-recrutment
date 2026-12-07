"""Collection MongoDB `sessions` : refresh tokens hachés et révocation."""

from datetime import datetime
from typing import ClassVar

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import IndexModel

from . import utcnow


class Session(Document):
    user_id: PydanticObjectId
    sid: Indexed(str, unique=True)  # type: ignore[valid-type]
    family_id: str
    refresh_token_hash: Indexed(str, unique=True)  # type: ignore[valid-type]
    access_jti: str | None = None
    expires_at: datetime
    revoked_at: datetime | None = None
    created_at: datetime = Field(default_factory=utcnow)
    ip: str | None = None
    user_agent: str | None = None

    @property
    def is_revoked(self) -> bool:
        return self.revoked_at is not None

    class Settings:
        name = "sessions"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("user_id", 1), ("created_at", -1)]),
            IndexModel([("family_id", 1)]),
        ]
