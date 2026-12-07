"""Accès données de la collection `departments`."""

from beanie import PydanticObjectId

from ..models.department import Department
from .category_repo import slugify


class DepartmentRepository:
    async def list(self) -> list[Department]:
        return await Department.find_all().sort("+name").to_list()

    async def get(self, department_id: str) -> Department | None:
        try:
            return await Department.get(PydanticObjectId(department_id))
        except Exception:  # noqa: BLE001
            return None

    async def create(self, *, name: str, company_id, parent_id, head_id, description: str | None) -> Department:
        department = Department(
            name=name.strip(),
            slug=slugify(name),
            company_id=company_id,
            parent_id=parent_id,
            head_id=head_id,
            description=description,
        )
        await department.insert()
        return department

    async def save(self, department: Department) -> Department:
        await department.save()
        return department
