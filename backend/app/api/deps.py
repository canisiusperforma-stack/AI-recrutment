"""Dépendances FastAPI : extraction du token, RBAC, pagination."""

from typing import Annotated

from fastapi import Depends, Request
from pymongo.asynchronous.database import AsyncDatabase

from ..core.config import Settings, get_settings
from ..core.constants import Role, UserStatus
from ..core.database import get_database
from ..core.exceptions import ForbiddenError, UnauthorizedError
from ..core.permissions import Permission, effective_permissions
from ..core.security import decode_token
from ..models.user import User
from ..repositories.user_repo import UserRepository
from ..services.auth_service import RequestMeta

_user_repo = UserRepository()


def get_app_settings() -> Settings:
    return get_settings()


async def get_db() -> AsyncDatabase:
    return get_database()


def _extract_access_token(request: Request) -> str | None:
    header = request.headers.get("Authorization", "")
    if header.lower().startswith("bearer "):
        return header[7:].strip()
    return request.cookies.get("access_token")


def get_request_meta(request: Request) -> RequestMeta:
    forwarded = request.headers.get("X-Forwarded-For")
    ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else None)
    return RequestMeta(ip=ip, user_agent=request.headers.get("User-Agent"))


async def get_current_user(request: Request) -> User:
    """Authentifie la requête. Le rôle et les permissions sont relus depuis MongoDB."""
    token = _extract_access_token(request)
    if not token:
        raise UnauthorizedError("Authentification requise")

    payload = decode_token(token)
    if payload.get("type") != "access":
        raise UnauthorizedError("Type de token incorrect")

    user = await _user_repo.get_by_id(payload["sub"])
    if user is None or user.status != UserStatus.ACTIVE:
        raise UnauthorizedError("Compte introuvable ou inactif")
    if user.token_version != payload.get("ver"):
        raise UnauthorizedError("Session révoquée, veuillez vous reconnecter")
    return user


async def get_current_user_sid(request: Request) -> str | None:
    token = _extract_access_token(request)
    if not token:
        return None
    try:
        payload = decode_token(token)
    except UnauthorizedError:
        return None
    return payload.get("sid")


def require_permissions(*required: Permission):
    async def dependency(user: User = Depends(get_current_user)) -> User:
        granted = effective_permissions(
            user.role, user.extra_permissions, user.revoked_permissions
        )
        if not set(required).issubset(granted):
            raise ForbiddenError("Permission insuffisante")
        return user

    return dependency


def require_role(*roles: Role):
    async def dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise ForbiddenError("Rôle non autorisé")
        return user

    return dependency


async def require_verified_email(user: User = Depends(get_current_user)) -> User:
    if not user.is_email_verified:
        raise ForbiddenError("Vérifiez votre adresse email pour continuer")
    return user


async def get_optional_user(request: Request) -> User | None:
    """Utilisateur optionnel pour les routes publiques (ex. : favoris)."""
    token = _extract_access_token(request)
    if not token:
        return None
    try:
        payload = decode_token(token)
        if payload.get("type") != "access":
            return None
        user = await _user_repo.get_by_id(payload["sub"])
    except Exception:  # noqa: BLE001 - un token invalide est traité comme anonyme
        return None
    if user is None or user.status != UserStatus.ACTIVE or user.token_version != payload.get("ver"):
        return None
    return user


OptionalUser = Annotated[User | None, Depends(get_optional_user)]

CurrentUser = Annotated[User, Depends(get_current_user)]
AdminUser = Annotated[User, Depends(require_role(Role.ADMIN))]
