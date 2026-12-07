"""Schémas d'entrée/sortie du module authentification."""

import re

from pydantic import BaseModel, ConfigDict, Field, field_validator

from ..core.constants import Role, UserStatus
from ..core.permissions import Permission

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def validate_password(value: str) -> str:
    if len(value) < 8:
        raise ValueError("Le mot de passe doit contenir au moins 8 caractères")
    if not re.search(r"[a-z]", value):
        raise ValueError("Le mot de passe doit contenir une minuscule")
    if not re.search(r"[A-Z]", value):
        raise ValueError("Le mot de passe doit contenir une majuscule")
    if not re.search(r"\d", value):
        raise ValueError("Le mot de passe doit contenir un chiffre")
    return value


def validate_email(value: str) -> str:
    normalized = value.strip().lower()
    if not EMAIL_RE.match(normalized):
        raise ValueError("Adresse email invalide")
    return normalized


class RegisterRequest(BaseModel):
    email: str
    password: str
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        return validate_email(value)

    @field_validator("password")
    @classmethod
    def _password(cls, value: str) -> str:
        return validate_password(value)


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        return validate_email(value)


class RefreshRequest(BaseModel):
    """Le token peut venir du cookie httpOnly ou du corps (clients non-navigateur)."""

    refresh_token: str | None = None


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class SessionUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    role: Role
    status: UserStatus
    is_email_verified: bool
    permissions: list[Permission]
    first_name: str | None = None
    last_name: str | None = None
    avatar_url: str | None = None
    phone_number: str | None = None
    headline: str | None = None
    location: str | None = None
    bio: str | None = None
    linkedin_url: str | None = None


class AuthResponse(TokenPair):
    user: SessionUser


def validate_code(value: str) -> str:
    code = value.strip()
    if not re.fullmatch(r"\d{6}", code):
        raise ValueError("Le code doit contenir 6 chiffres")
    return code


class VerifyEmailRequest(BaseModel):
    email: str
    code: str

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        return validate_email(value)

    @field_validator("code")
    @classmethod
    def _code(cls, value: str) -> str:
        return validate_code(value)


class ForgotPasswordRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        return validate_email(value)


class ResetPasswordRequest(BaseModel):
    email: str
    code: str
    new_password: str

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        return validate_email(value)

    @field_validator("code")
    @classmethod
    def _code(cls, value: str) -> str:
        return validate_code(value)

    @field_validator("new_password")
    @classmethod
    def _password(cls, value: str) -> str:
        return validate_password(value)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def _password(cls, value: str) -> str:
        return validate_password(value)


class UpdateProfileRequest(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    phone: str | None = Field(default=None, max_length=30)
    location: str | None = Field(default=None, max_length=150)
    headline: str | None = Field(default=None, max_length=200)
    summary: str | None = Field(default=None, max_length=2000)
    skills: list[str] | None = None
    avatar_url: str | None = Field(default=None, max_length=500)
    phone_number: str | None = Field(default=None, max_length=30)
    bio: str | None = Field(default=None, max_length=2000)
    linkedin_url: str | None = Field(default=None, max_length=300)


class MessageResponse(BaseModel):
    message: str
