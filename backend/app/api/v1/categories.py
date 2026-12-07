"""Endpoints /api/v1/categories — référentiel des métiers."""

from typing import Annotated

from fastapi import APIRouter, Depends

from ...api.deps import require_permissions
from ...core.permissions import Permission
from ...models.user import User
from ...schemas.job import CategoryCreate, CategoryOut, CategoryUpdate
from ...services.catalog_service import CatalogService

router = APIRouter(prefix="/categories", tags=["categories"])
_service = CatalogService()

AdminCatalog = Annotated[User, Depends(require_permissions(Permission.CATEGORIES_MANAGE))]


@router.get("/", response_model=list[CategoryOut], summary="Liste des catégories actives")
async def list_categories() -> list[CategoryOut]:
    return await _service.list_categories()


@router.post("/", response_model=CategoryOut, status_code=201, summary="Créer une catégorie (admin)")
async def create_category(payload: CategoryCreate, admin: AdminCatalog) -> CategoryOut:
    return await _service.create_category(payload)


@router.patch("/{category_id}", response_model=CategoryOut, summary="Modifier une catégorie (admin)")
async def update_category(
    category_id: str,
    payload: CategoryUpdate,
    admin: AdminCatalog,
) -> CategoryOut:
    return await _service.update_category(category_id, payload)
