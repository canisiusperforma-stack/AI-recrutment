"""Primitives de sécurité : hachage Argon2id, JWT et empreintes de tokens."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from .config import settings
from .constants import TokenType
from .exceptions import UnauthorizedError

_password_hasher = PasswordHasher()


def hash_password(plain: str) -> str:
    return _password_hasher.hash(plain)


def verify_password(hashed: str, plain: str) -> bool:
    try:
        return _password_hasher.verify(hashed, plain)
    except VerifyMismatchError:
        return False


def hash_token(raw: str) -> str:
    """Empreinte SHA-256 d'un token : on ne stocke jamais le token en clair."""
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def new_identifier() -> str:
    return secrets.token_urlsafe(32)


def generate_numeric_code(length: int = 6) -> str:
    """Code à usage unique, généré côté serveur (jamais devinable côté client)."""
    return str(secrets.randbelow(10**length)).zfill(length)


def create_token(
    subject: str,
    token_type: TokenType,
    extra: dict[str, Any] | None = None,
    expires_delta: timedelta | None = None,
) -> str:
    now = datetime.now(UTC)
    if expires_delta is None:
        if token_type == TokenType.ACCESS:
            expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        elif token_type == TokenType.REFRESH:
            expires_delta = timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        elif token_type == TokenType.EMAIL_VERIFY:
            expires_delta = timedelta(hours=24)
        else:
            expires_delta = timedelta(hours=1)

    payload: dict[str, Any] = {
        "sub": subject,
        "type": token_type.value,
        "iat": now,
        "exp": now + expires_delta,
        "jti": new_identifier(),
    }
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str, expected_type: TokenType | None = None) -> dict[str, Any]:
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Token invalide ou expiré") from exc

    if expected_type is not None and payload.get("type") != expected_type.value:
        raise UnauthorizedError("Type de token incorrect")
    return payload
