"""Accès données de la collection `categories`."""

from beanie import PydanticObjectId

from ..models.category import Category


def slugify(value: str) -> str:
    normalized = value.lower().strip()
    return "-".join("".join(c if c.isalnum() else " " for c in normalized).split())


class CategoryRepository:
    async def list(self, active_only: bool = True) -> list[Category]:
        query = Category.find(Category.active == True) if active_only else Category.find_all()
        return await query.sort("+name").to_list()

    async def get(self, category_id: str) -> Category | None:
        try:
            return await Category.get(PydanticObjectId(category_id))
        except Exception:  # noqa: BLE001
            return None

    async def get_by_name(self, name: str) -> Category | None:
        return await Category.find_one(Category.name == name.strip())

    async def create(self, name: str, description: str | None) -> Category:
        category = Category(name=name.strip(), slug=slugify(name), description=description)
        await category.insert()
        return category

    async def save(self, category: Category) -> Category:
        await category.save()
        return category
