"""Gestion des référentiels : catégories et départements."""

from beanie import PydanticObjectId

from ..core.exceptions import ConflictError, NotFoundError
from ..models.category import Category
from ..models.department import Department
from ..repositories.category_repo import CategoryRepository, slugify
from ..repositories.department_repo import DepartmentRepository
from ..schemas.job import (
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    DepartmentCreate,
    DepartmentOut,
    DepartmentUpdate,
)


class CatalogService:
    def __init__(
        self,
        categories: CategoryRepository | None = None,
        departments: DepartmentRepository | None = None,
    ) -> None:
        self.categories = categories or CategoryRepository()
        self.departments = departments or DepartmentRepository()

    @staticmethod
    def _category_out(item: Category) -> CategoryOut:
        return CategoryOut(
            id=str(item.id),
            name=item.name,
            slug=item.slug,
            description=item.description,
            active=item.active,
        )

    @staticmethod
    def _department_out(item: Department) -> DepartmentOut:
        return DepartmentOut(
            id=str(item.id),
            name=item.name,
            slug=item.slug,
            company_id=str(item.company_id) if item.company_id else None,
            parent_id=str(item.parent_id) if item.parent_id else None,
            head_id=str(item.head_id) if item.head_id else None,
            description=item.description,
        )

    @staticmethod
    def _oid(value: str | None) -> PydanticObjectId | None:
        if not value:
            return None
        try:
            return PydanticObjectId(value)
        except Exception:  # noqa: BLE001
            return None

    async def list_categories(self, active_only: bool = True) -> list[CategoryOut]:
        return [self._category_out(item) for item in await self.categories.list(active_only)]

    async def create_category(self, payload: CategoryCreate) -> CategoryOut:
        if await self.categories.get_by_name(payload.name):
            raise ConflictError("Cette catégorie existe déjà")
        return self._category_out(
            await self.categories.create(payload.name, payload.description)
        )

    async def update_category(self, category_id: str, payload: CategoryUpdate) -> CategoryOut:
        category = await self.categories.get(category_id)
        if category is None:
            raise NotFoundError("Catégorie introuvable")
        for field, value in payload.model_dump(exclude_unset=True, exclude_none=True).items():
            setattr(category, field, value)
        if payload.name:
            category.slug = slugify(payload.name)
        return self._category_out(await self.categories.save(category))

    async def list_departments(self) -> list[DepartmentOut]:
        return [self._department_out(item) for item in await self.departments.list()]

    async def create_department(self, payload: DepartmentCreate) -> DepartmentOut:
        department = await self.departments.create(
            name=payload.name,
            company_id=self._oid(payload.company_id),
            parent_id=self._oid(payload.parent_id),
            head_id=self._oid(payload.head_id),
            description=payload.description,
        )
        return self._department_out(department)

    async def update_department(self, department_id: str, payload: DepartmentUpdate) -> DepartmentOut:
        department = await self.departments.get(department_id)
        if department is None:
            raise NotFoundError("Département introuvable")
        for field, value in payload.model_dump(exclude_unset=True, exclude_none=True).items():
            setattr(department, field, self._oid(value) if field.endswith("_id") else value)
        if payload.name:
            department.slug = slugify(payload.name)
        return self._department_out(await self.departments.save(department))
