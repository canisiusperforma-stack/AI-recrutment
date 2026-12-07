"""Endpoints /api/v1/departments — organigramme."""

from typing import Annotated

from fastapi import APIRouter, Depends

from ...api.deps import require_permissions
from ...core.permissions import Permission
from ...models.user import User
from ...schemas.job import DepartmentCreate, DepartmentOut, DepartmentUpdate
from ...services.catalog_service import CatalogService

router = APIRouter(prefix="/departments", tags=["departments"])
_service = CatalogService()

AdminDepartments = Annotated[User, Depends(require_permissions(Permission.DEPARTMENTS_MANAGE))]


@router.get("/", response_model=list[DepartmentOut], summary="Liste des départements")
async def list_departments() -> list[DepartmentOut]:
    return await _service.list_departments()


@router.post("/", response_model=DepartmentOut, status_code=201, summary="Créer un département (admin)")
async def create_department(payload: DepartmentCreate, admin: AdminDepartments) -> DepartmentOut:
    return await _service.create_department(payload)


@router.patch("/{department_id}", response_model=DepartmentOut, summary="Modifier un département (admin)")
async def update_department(
    department_id: str,
    payload: DepartmentUpdate,
    admin: AdminDepartments,
) -> DepartmentOut:
    return await _service.update_department(department_id, payload)
