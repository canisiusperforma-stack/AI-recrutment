"""Schémas de gestion des comptes utilisateurs (espace administrateur)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from ..core.constants import Role, UserStatus
from ..core.permissions import Permission
from .auth import validate_email, validate_password


class UserCreateRequest(BaseModel):
    email: str
    password: str
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    role: Role
    company_id: str | None = None
    department_id: str | None = None

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        return validate_email(value)

    @field_validator("password")
    @classmethod
    def _password(cls, value: str) -> str:
        return validate_password(value)

    @field_validator("role")
    @classmethod
    def _role(cls, value: Role) -> Role:
        if value in {Role.ANONYMOUS, Role.CANDIDATE}:
            raise ValueError("Utilisez /auth/register pour les candidats")
        return value


class UserUpdateRequest(BaseModel):
    role: Role | None = None
    status: UserStatus | None = None
    extra_permissions: list[Permission] | None = None
    revoked_permissions: list[Permission] | None = None
    company_id: str | None = None
    department_id: str | None = None

    @field_validator("role")
    @classmethod
    def _role(cls, value: Role | None) -> Role | None:
        if value == Role.ANONYMOUS:
            raise ValueError("ANONYMOUS n'est pas un rôle assignable")
        return value


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    role: Role
    status: UserStatus
    is_email_verified: bool
    token_version: int
    extra_permissions: list[Permission]
    revoked_permissions: list[Permission]
    created_at: datetime
    last_login_at: datetime | None


class UserList(BaseModel):
    items: list[UserOut]
    total: int
    page: int
    page_size: int
    pages: int


class PermissionItem(BaseModel):
    value: str
    name: str


class PermissionList(BaseModel):
    roles: dict[str, list[str]]
    all: list[PermissionItem]
