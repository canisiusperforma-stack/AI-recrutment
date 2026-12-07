"""Collection MongoDB `users`."""

from datetime import datetime
from typing import ClassVar

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import IndexModel

from ..core.constants import Role, UserStatus
from ..core.permissions import Permission
from . import utcnow


class User(Document):
    email: Indexed(str, unique=True)  # type: ignore[valid-type]
    password_hash: str
    role: Role = Role.CANDIDATE
    status: UserStatus = UserStatus.ACTIVE

    company_id: PydanticObjectId | None = None
    department_id: PydanticObjectId | None = None

    is_email_verified: bool = False
    email_verification_token_hash: str | None = None
    email_verification_expires_at: datetime | None = None

    password_reset_token_hash: str | None = None
    password_reset_expires_at: datetime | None = None

    # Incrémenté lors d'un changement de mot de passe : révoque tous les tokens existants.
    token_version: int = 0

    extra_permissions: list[Permission] = Field(default_factory=list)
    revoked_permissions: list[Permission] = Field(default_factory=list)

    mfa_enabled: bool = False
    last_login_at: datetime | None = None

    # Profil enrichi
    avatar_url: str | None = None
    avatar_key: str | None = None
    phone_number: str | None = None
    headline: str | None = None
    location: str | None = None
    bio: str | None = None
    linkedin_url: str | None = None

    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "users"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("role", 1), ("status", 1)]),
            IndexModel([("company_id", 1), ("department_id", 1)]),
        ]
