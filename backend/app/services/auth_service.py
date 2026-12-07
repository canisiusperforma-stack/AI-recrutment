"""Cas d'utilisation d'authentification : inscription, connexion, tokens, vérification, MDP."""

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from beanie import PydanticObjectId

from ..core.config import settings
from ..core.constants import Role, TokenType, UserStatus
from ..core.exceptions import (
    ConflictError,
    ForbiddenError,
    NotFoundError,
    UnauthorizedError,
)
from ..core.permissions import effective_permissions
from ..core.rate_limit import check_rate_limit
from ..core.security import (
    create_token,
    decode_token,
    generate_numeric_code,
    hash_password,
    hash_token,
    new_identifier,
    verify_password,
)
from ..models import as_utc
from ..models.candidate import Candidate
from ..models.user import User
from ..modules.notifications.email import (
    send_password_reset_code,
    send_verification_code,
)
from ..repositories.candidate_repo import CandidateRepository
from ..repositories.session_repo import SessionRepository
from ..repositories.user_repo import UserRepository
from ..schemas.auth import (
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    SessionUser,
    TokenPair,
    UpdateProfileRequest,
)

_DUMMY_HASH = hash_password("NotARealPassword123!")
CODE_TTL = timedelta(minutes=15)


@dataclass(frozen=True)
class RequestMeta:
    ip: str | None = None
    user_agent: str | None = None


class AuthService:
    def __init__(
        self,
        users: UserRepository | None = None,
        sessions: SessionRepository | None = None,
        candidates: CandidateRepository | None = None,
    ) -> None:
        self.users = users or UserRepository()
        self.sessions = sessions or SessionRepository()
        self.candidates = candidates or CandidateRepository()

    # ---------- helpers ----------
    def _session_user(self, user: User, candidate: Candidate | None) -> SessionUser:
        permissions = sorted(
            effective_permissions(
                user.role, user.extra_permissions, user.revoked_permissions
            ),
            key=lambda item: item.value,
        )
        return SessionUser(
            id=str(user.id),
            email=user.email,
            role=user.role,
            status=user.status,
            is_email_verified=user.is_email_verified,
            permissions=permissions,
            first_name=candidate.first_name if candidate else None,
            last_name=candidate.last_name if candidate else None,
            avatar_url=getattr(user, "avatar_url", None),
            phone_number=getattr(user, "phone_number", None) or (getattr(candidate, "phone", None) if candidate else None),
            headline=getattr(user, "headline", None) or (getattr(candidate, "headline", None) if candidate else None),
            location=getattr(user, "location", None) or (getattr(candidate, "location", None) if candidate else None),
            bio=getattr(user, "bio", None) or (getattr(candidate, "summary", None) if candidate else None),
            linkedin_url=getattr(user, "linkedin_url", None) or (getattr(candidate, "linkedin_url", None) if candidate else None),
        )

    async def _issue_tokens(self, user: User, meta: RequestMeta, family_id: str | None = None) -> TokenPair:
        family_id = family_id or new_identifier()
        sid = new_identifier()
        access_jti = new_identifier()
        now = datetime.now(UTC)

        access_token = create_token(
            str(user.id),
            TokenType.ACCESS,
            {
                "ver": user.token_version,
                "role": user.role.value,
                "sid": sid,
                "jti": access_jti,
            },
        )
        refresh_expires = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        refresh_token = create_token(
            str(user.id),
            TokenType.REFRESH,
            {
                "ver": user.token_version,
                "sid": sid,
                "family": family_id,
                "jti": new_identifier(),
            },
            expires_delta=timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        )

        await self.sessions.create(
            user_id=user.id,
            sid=sid,
            family_id=family_id,
            refresh_token_hash=hash_token(refresh_token),
            expires_at=refresh_expires,
            access_jti=access_jti,
            ip=meta.ip,
            user_agent=meta.user_agent,
        )
        return TokenPair(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        )
    # ---------- inscription / connexion ----------
    async def register(self, payload: RegisterRequest, meta: RequestMeta) -> AuthResponse:
        await check_rate_limit(f"register:ip:{meta.ip or 'unknown'}", 10, 3600)
        if await self.users.email_exists(payload.email):
            raise ConflictError("Un compte existe déjà avec cette adresse email")

        user = User(
            email=payload.email,
            password_hash=hash_password(payload.password),
            role=Role.CANDIDATE,  # le rôle est forcé côté backend
            status=UserStatus.ACTIVE,
        )
        await self.users.save(user)
        candidate = await self.candidates.create(
            user_id=user.id,
            first_name=payload.first_name,
            last_name=payload.last_name,
        )

        code = generate_numeric_code()
        user.email_verification_token_hash = hash_token(code)
        user.email_verification_expires_at = datetime.now(UTC) + CODE_TTL
        await self.users.save(user)
        send_verification_code(user.email, code)

        tokens = await self._issue_tokens(user, meta)
        return AuthResponse(**tokens.model_dump(), user=self._session_user(user, candidate))

    async def login(self, payload: LoginRequest, meta: RequestMeta) -> AuthResponse:
        await check_rate_limit(f"login:email:{payload.email}", 5, 60)
        await check_rate_limit(f"login:ip:{meta.ip or 'unknown'}", 20, 60)

        user = await self.users.get_by_email(payload.email)
        stored_hash = user.password_hash if user else _DUMMY_HASH
        if not verify_password(stored_hash, payload.password) or user is None:
            raise UnauthorizedError("Email ou mot de passe incorrect")
        if user.status != UserStatus.ACTIVE:
            raise ForbiddenError("Ce compte est suspendu ou supprimé")

        user.last_login_at = datetime.now(UTC)
        await self.users.save(user)
        candidate = await self.candidates.get_by_user_id(user.id)
        tokens = await self._issue_tokens(user, meta)
        return AuthResponse(**tokens.model_dump(), user=self._session_user(user, candidate))

    async def refresh(self, token: str, meta: RequestMeta) -> TokenPair:
        payload = decode_token(token, TokenType.REFRESH)
        session = await self.sessions.get_by_refresh_hash(hash_token(token))
        if session is None:
            raise UnauthorizedError("Session de rafraîchissement inconnue")
        if session.sid != payload.get("sid") or session.is_revoked:
            # Réutilisation d'un token déjà rotationné : révocation de toute la famille.
            await self.sessions.revoke_family(session.user_id, session.family_id)
            raise UnauthorizedError("Session révoquée, veuillez vous reconnecter")
        expires_at = as_utc(session.expires_at)
        if expires_at is None or expires_at < datetime.now(UTC):
            raise UnauthorizedError("Session expirée")

        user = await self.users.get_by_id(payload["sub"])
        if (
            user is None
            or user.status != UserStatus.ACTIVE
            or user.token_version != payload.get("ver")
        ):
            await self.sessions.revoke(session)
            raise UnauthorizedError("Session invalide")

        await self.sessions.revoke(session)
        return await self._issue_tokens(user, meta, family_id=session.family_id)

    async def logout(self, refresh_token: str | None, sid: str | None, user_id: PydanticObjectId) -> MessageResponse:
        if refresh_token:
            decode_token(refresh_token, TokenType.REFRESH)
            session = await self.sessions.get_by_refresh_hash(hash_token(refresh_token))
            if session and session.user_id == user_id:
                await self.sessions.revoke(session)
            return MessageResponse(message="Déconnecté")
        if sid:
            session = await self.sessions.get_by_sid(sid)
            if session and session.user_id == user_id:
                await self.sessions.revoke(session)
            return MessageResponse(message="Déconnecté")
        await self.sessions.revoke_all_for_user(user_id)
        return MessageResponse(message="Toutes les sessions ont été révoquées")

    # ---------- email / mot de passe ----------
    async def verify_email(self, email: str, code: str) -> MessageResponse:
        await check_rate_limit(f"verify:{email}", 10, 3600)
        user = await self.users.get_by_email(email)
        if user is None:
            raise NotFoundError("Utilisateur introuvable")
        expires_at = as_utc(user.email_verification_expires_at)
        if (
            not user.email_verification_token_hash
            or user.email_verification_token_hash != hash_token(code)
            or (expires_at is not None and expires_at < datetime.now(UTC))
        ):
            raise UnauthorizedError("Code de vérification invalide ou expiré")
        user.is_email_verified = True
        user.email_verification_token_hash = None
        user.email_verification_expires_at = None
        await self.users.save(user)
        return MessageResponse(message="Adresse email vérifiée")

    async def resend_verification(self, user: User) -> MessageResponse:
        if user.is_email_verified:
            return MessageResponse(message="Adresse email déjà vérifiée")
        await check_rate_limit(f"resend:{user.email}", 5, 3600)
        code = generate_numeric_code()
        user.email_verification_token_hash = hash_token(code)
        user.email_verification_expires_at = datetime.now(UTC) + CODE_TTL
        await self.users.save(user)
        send_verification_code(user.email, code)
        return MessageResponse(message="Nouveau code de vérification envoyé")

    async def forgot_password(self, email: str) -> MessageResponse:
        await check_rate_limit(f"forgot:{email}", 3, 3600)
        user = await self.users.get_by_email(email)
        if user and user.status == UserStatus.ACTIVE:
            code = generate_numeric_code()
            user.password_reset_token_hash = hash_token(code)
            user.password_reset_expires_at = datetime.now(UTC) + CODE_TTL
            await self.users.save(user)
            send_password_reset_code(user.email, code)
        # Réponse identique dans tous les cas : pas d'énumération de comptes.
        return MessageResponse(message="Si ce compte existe, un code a été envoyé")

    async def reset_password(self, email: str, code: str, new_password: str) -> MessageResponse:
        await check_rate_limit(f"reset:{email}", 10, 3600)
        user = await self.users.get_by_email(email)
        expires_at = as_utc(user.password_reset_expires_at) if user else None
        if (
            user is None
            or not user.password_reset_token_hash
            or user.password_reset_token_hash != hash_token(code)
            or (expires_at is not None and expires_at < datetime.now(UTC))
        ):
            raise UnauthorizedError("Code de réinitialisation invalide ou expiré")
        await self._set_new_password(user, new_password)
        user.password_reset_token_hash = None
        user.password_reset_expires_at = None
        await self.users.save(user)
        return MessageResponse(message="Mot de passe mis à jour")

    async def change_password(self, user: User, payload: ChangePasswordRequest) -> MessageResponse:
        if not verify_password(user.password_hash, payload.current_password):
            raise UnauthorizedError("Mot de passe actuel incorrect")
        await self._set_new_password(user, payload.new_password)
        return MessageResponse(message="Mot de passe modifié, veuillez vous reconnecter")

    async def _set_new_password(self, user: User, new_password: str) -> None:
        user.password_hash = hash_password(new_password)
        user.token_version += 1
        await self.sessions.revoke_all_for_user(user.id)
        await self.users.save(user)

    # ---------- profil ----------
    async def get_me(self, user: User) -> SessionUser:
        candidate = await self.candidates.get_by_user_id(user.id)
        return self._session_user(user, candidate)

    async def update_profile(self, user: User, payload: UpdateProfileRequest) -> SessionUser:
        candidate = await self.candidates.get_by_user_id(user.id)
        if candidate is None:
            candidate = await self.candidates.create(
                user_id=user.id,
                first_name=payload.first_name or "-",
                last_name=payload.last_name or "-",
            )
        await self.candidates.update(candidate, payload)

        updates = {
            "avatar_url": payload.avatar_url,
            "phone_number": payload.phone_number if payload.phone_number is not None else payload.phone,
            "headline": payload.headline,
            "location": payload.location,
            "bio": payload.bio if payload.bio is not None else payload.summary,
            "linkedin_url": payload.linkedin_url,
        }
        for field, value in updates.items():
            if value is not None:
                setattr(user, field, value)
        from ..models import utcnow
        user.updated_at = utcnow()
        await self.users.save(user)

        candidate = await self.candidates.get_by_user_id(user.id)
        return self._session_user(user, candidate)