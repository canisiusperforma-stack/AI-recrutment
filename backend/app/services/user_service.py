"""Cas d'utilisation de gestion des comptes (espace administrateur)."""

from beanie import PydanticObjectId

from ..core.constants import Role, UserStatus
from ..core.exceptions import ConflictError, ForbiddenError, NotFoundError
from ..core.permissions import ALL_PERMISSIONS, ROLE_PERMISSIONS
from ..core.security import hash_password
from ..models.user import User
from ..repositories.candidate_repo import CandidateRepository
from ..repositories.session_repo import SessionRepository
from ..repositories.user_repo import UserRepository
from ..schemas.user import (
    PermissionItem,
    PermissionList,
    UserCreateRequest,
    UserList,
    UserOut,
    UserUpdateRequest,
)


class UserService:
    def __init__(
        self,
        users: UserRepository | None = None,
        candidates: CandidateRepository | None = None,
        sessions: SessionRepository | None = None,
    ) -> None:
        self.users = users or UserRepository()
        self.candidates = candidates or CandidateRepository()
        self.sessions = sessions or SessionRepository()

    def _to_out(self, user) -> UserOut:
        return UserOut(
            id=str(user.id),
            email=user.email,
            role=user.role,
            status=user.status,
            is_email_verified=user.is_email_verified,
            token_version=user.token_version,
            extra_permissions=user.extra_permissions,
            revoked_permissions=user.revoked_permissions,
            created_at=user.created_at,
            last_login_at=user.last_login_at,
        )

    async def create_user(self, payload: UserCreateRequest) -> UserOut:
        if await self.users.email_exists(payload.email):
            raise ConflictError("Un compte existe déjà avec cette adresse email")
        user = User(
            email=payload.email,
            password_hash=hash_password(payload.password),
            role=payload.role,
            status=UserStatus.ACTIVE,
            is_email_verified=True,  # compte créé par un administrateur de confiance
            company_id=self._object_id(payload.company_id),
            department_id=self._object_id(payload.department_id),
        )
        await self.users.save(user)
        await self.candidates.create(
            user_id=user.id,
            first_name=payload.first_name,
            last_name=payload.last_name,
            company_id=user.company_id,
        )
        return self._to_out(user)

    async def update_user(
        self, user_id: str, payload: UserUpdateRequest, current_admin_id: PydanticObjectId
    ) -> UserOut:
        user = await self.users.get_by_id(user_id)
        if user is None:
            raise NotFoundError("Utilisateur introuvable")
        if user.id == current_admin_id and (
            payload.status not in (None, UserStatus.ACTIVE)
            or (payload.role is not None and payload.role != Role.ADMIN)
        ):
            raise ForbiddenError("Un administrateur ne peut pas se suspendre ou se rétrograder")

        data = payload.model_dump(exclude_unset=True, exclude_none=True)
        for field, value in data.items():
            if field in {"company_id", "department_id"}:
                value = self._object_id(value)
            setattr(user, field, value)
        user.token_version += 1  # révoque les tokens existants lors d'un changement de droits
        await self.users.save(user)
        await self.sessions.revoke_all_for_user(user.id)
        return self._to_out(user)

    async def delete_user(self, user_id: str, current_admin_id: PydanticObjectId) -> None:
        user = await self.users.get_by_id(user_id)
        if user is None:
            raise NotFoundError("Utilisateur introuvable")
        if user.id == current_admin_id:
            raise ForbiddenError("Un administrateur ne peut pas supprimer son propre compte")
        user.status = UserStatus.DELETED
        user.token_version += 1
        await self.users.save(user)
        await self.sessions.revoke_all_for_user(user.id)

    async def list_users(
        self,
        *,
        role: Role | None,
        status: UserStatus | None,
        email_contains: str | None,
        page: int,
        page_size: int,
    ) -> UserList:
        items, total = await self.users.list_users(
            role=role,
            status=status,
            email_contains=email_contains,
            page=page,
            page_size=page_size,
        )
        return UserList(
            items=[self._to_out(item) for item in items],
            total=total,
            page=page,
            page_size=page_size,
            pages=(total + page_size - 1) // page_size,
        )

    def permissions_catalog(self) -> PermissionList:
        catalog = PermissionList(
            roles={role.value: [p.value for p in perms] for role, perms in ROLE_PERMISSIONS.items()},
            all=[PermissionItem(value=p.value, name=p.name.replace("_", " ").title()) for p in ALL_PERMISSIONS],
        )
        return catalog

    @staticmethod
    def _object_id(value: str | PydanticObjectId | None) -> PydanticObjectId | None:
        if value is None or value == "":
            return None
        try:
            return PydanticObjectId(value)
        except Exception:  # noqa: BLE001 - valeur invalide => None
            return None
