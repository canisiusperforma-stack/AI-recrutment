"""Endpoints /api/v1/auth — inscriptions, connexion, sessions, profil."""

import logging
import uuid

from bson.errors import InvalidId
from fastapi import APIRouter, Depends, File, Request, Response, UploadFile
from fastapi.responses import Response as RawResponse

from ...api.deps import (
    CurrentUser,
    get_current_user_sid,
    get_request_meta,
)
from ...core.config import settings
from ...core.exceptions import BadRequestError, NotFoundError, UnauthorizedError
from ...modules.storage.s3_client import store
from ...schemas.auth import (
    AuthResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    SessionUser,
    TokenPair,
    UpdateProfileRequest,
    VerifyEmailRequest,
)
from ...services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])

_service = AuthService()
logger = logging.getLogger(__name__)

ACCESS_COOKIE = "access_token"
REFRESH_COOKIE = "refresh_token"


def _set_auth_cookies(response: Response, tokens: TokenPair) -> None:
    common = {
        "httponly": True,
        "secure": settings.ENVIRONMENT == "production",
        "samesite": "lax",
        "path": "/",
    }
    response.set_cookie(
        ACCESS_COOKIE,
        tokens.access_token,
        max_age=tokens.expires_in,
        **common,
    )
    response.set_cookie(
        REFRESH_COOKIE,
        tokens.refresh_token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        **common,
    )


def _clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(ACCESS_COOKIE, path="/")
    response.delete_cookie(REFRESH_COOKIE, path="/")


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=201,
    summary="Inscription d'un candidat",
)
async def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
) -> AuthResponse:
    result = await _service.register(payload, get_request_meta(request))
    _set_auth_cookies(response, result)
    return result


@router.post("/login", response_model=AuthResponse, summary="Connexion")
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
) -> AuthResponse:
    result = await _service.login(payload, get_request_meta(request))
    _set_auth_cookies(response, result)
    return result


@router.post("/logout", response_model=MessageResponse, summary="Déconnexion")
async def logout(
    request: Request,
    response: Response,
    user: CurrentUser,
    sid: str | None = Depends(get_current_user_sid),
    payload: RefreshRequest | None = None,
) -> MessageResponse:
    token = payload.refresh_token if payload else None
    if not token:
        token = request.cookies.get(REFRESH_COOKIE)
    result = await _service.logout(token, sid, user.id)
    _clear_auth_cookies(response)
    return result


@router.post("/refresh", response_model=TokenPair, summary="Renouvellement des tokens (rotation)")
async def refresh(
    response: Response,
    request: Request,
    payload: RefreshRequest | None = None,
) -> TokenPair:
    token = payload.refresh_token if payload else None
    if not token:
        token = request.cookies.get(REFRESH_COOKIE)
    if not token:
        raise UnauthorizedError("Refresh token manquant")
    tokens = await _service.refresh(token, get_request_meta(request))
    _set_auth_cookies(response, tokens)
    return tokens


@router.post("/verify-email", response_model=MessageResponse, summary="Vérification par code à 6 chiffres")
async def verify_email(payload: VerifyEmailRequest) -> MessageResponse:
    return await _service.verify_email(payload.email, payload.code)


@router.post(
    "/resend-verification",
    response_model=MessageResponse,
    summary="Renvoyer le lien de vérification",
)
async def resend_verification(user: CurrentUser) -> MessageResponse:
    return await _service.resend_verification(user)


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    summary="Demande de réinitialisation du mot de passe",
)
async def forgot_password(payload: ForgotPasswordRequest) -> MessageResponse:
    return await _service.forgot_password(payload.email)


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    summary="Réinitialisation du mot de passe",
)
async def reset_password(payload: ResetPasswordRequest) -> MessageResponse:
    return await _service.reset_password(payload.email, payload.code, payload.new_password)


@router.get("/me", response_model=SessionUser, summary="Profil de la session courante")
async def me(user: CurrentUser) -> SessionUser:
    return await _service.get_me(user)


@router.patch(
    "/me",
    response_model=SessionUser,
    summary="Modification du profil",
)
async def update_me(
    payload: UpdateProfileRequest,
    user: CurrentUser,
) -> SessionUser:
    return await _service.update_profile(user, payload)


@router.post(
    "/change-password",
    response_model=MessageResponse,
    summary="Modification du mot de passe",
)
async def change_password(
    payload: ChangePasswordRequest,
    user: CurrentUser,
) -> MessageResponse:
    return await _service.change_password(user, payload)

MAX_AVATAR_SIZE = 10 * 1024 * 1024
ALLOWED_AVATAR_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


@router.post(
    "/me/avatar",
    response_model=SessionUser,
    summary="Importer une photo de profil",
)
async def upload_avatar(
    request: Request,
    user: CurrentUser,
    file: UploadFile = File(...),
) -> SessionUser:
    content_type = (file.content_type or "").lower().strip()
    if content_type not in ALLOWED_AVATAR_TYPES:
        raise BadRequestError("Format invalide. Utilisez JPG, PNG ou WEBP.")
    data = await file.read()
    if not data:
        raise BadRequestError("Fichier vide.")
    if len(data) > MAX_AVATAR_SIZE:
        raise BadRequestError("La photo ne doit pas dépasser 10 Mo.")

    ext = ALLOWED_AVATAR_TYPES[content_type]
    key = f"avatars/{user.id}/{uuid.uuid4().hex}{ext}"
    # remove old avatar if any
    old_key = getattr(user, "avatar_key", None)
    if old_key:
        try:
            await store.delete(old_key)
        except (OSError, RuntimeError) as exc:
            logger.warning("avatar_old_delete_failed user_id=%s error=%s", user.id, exc)
    await store.put(key, data, content_type)

    base = str(request.base_url).rstrip("/")
    from ...core.config import settings as _settings
    user.avatar_key = key
    user.avatar_url = f"{base}{_settings.API_V1_PREFIX}/auth/avatar/{user.id}?v={uuid.uuid4().hex[:8]}"
    await _service.users.save(user)
    return await _service.get_me(user)


@router.get(
    "/avatar/{user_id}",
    summary="Afficher une photo de profil",
)
async def get_avatar(user_id: str):
    from beanie import PydanticObjectId

    from ...models.user import User

    try:
        oid = PydanticObjectId(user_id)
    except (InvalidId, TypeError, ValueError):
        raise NotFoundError("Avatar introuvable")
    target = await User.get(oid)
    if target is None or not getattr(target, "avatar_key", None):
        raise NotFoundError("Avatar introuvable")
    data = await store.get(target.avatar_key)
    # infer content type from key
    key = target.avatar_key.lower()
    mime = "image/jpeg"
    if key.endswith(".png"):
        mime = "image/png"
    elif key.endswith(".webp"):
        mime = "image/webp"
    return RawResponse(content=data, media_type=mime, headers={"Cache-Control": "public, max-age=300"})
