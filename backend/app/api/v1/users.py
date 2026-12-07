"""Endpoints /api/v1/users — gestion des comptes (administrateur uniquement)."""

from fastapi import APIRouter, Query, Response

from ...api.deps import AdminUser
from ...core.constants import Role, UserStatus
from ...core.exceptions import NotFoundError
from ...schemas.user import (
    PermissionList,
    UserCreateRequest,
    UserList,
    UserOut,
    UserUpdateRequest,
)
from ...services.user_service import UserService

router = APIRouter(prefix="/users", tags=["users"])

_service = UserService()


@router.get(
    "/permissions/catalog",
    response_model=PermissionList,
    summary="Catalogue des rôles et permissions",
)
async def permissions_catalog(admin: AdminUser) -> PermissionList:
    return _service.permissions_catalog()


@router.get("/", response_model=UserList, summary="Liste des utilisateurs")
async def list_users(
    admin: AdminUser,
    role: Role | None = None,
    status: UserStatus | None = None,
    email_contains: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> UserList:
    return await _service.list_users(
        role=role,
        status=status,
        email_contains=email_contains,
        page=page,
        page_size=page_size,
    )


@router.post("/", response_model=UserOut, status_code=201, summary="Créer un compte RH ou admin")
async def create_user(payload: UserCreateRequest, admin: AdminUser) -> UserOut:
    return await _service.create_user(payload)


@router.get("/{user_id}", response_model=UserOut, summary="Détail d'un utilisateur")
async def get_user(user_id: str, admin: AdminUser) -> UserOut:
    user = await _service.users.get_by_id(user_id)
    if user is None:
        raise NotFoundError("Utilisateur introuvable")
    return _service._to_out(user)


@router.patch("/{user_id}", response_model=UserOut, summary="Modifier un compte")
async def update_user(
    user_id: str,
    payload: UserUpdateRequest,
    admin: AdminUser,
) -> UserOut:
    return await _service.update_user(user_id, payload, admin.id)


@router.delete("/{user_id}", status_code=204, summary="Supprimer (logiquement) un compte")
async def delete_user(user_id: str, admin: AdminUser) -> Response:
    await _service.delete_user(user_id, admin.id)
    return Response(status_code=204)
