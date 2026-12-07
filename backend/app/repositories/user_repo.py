"""Accès données de la collection `users`."""

from beanie import PydanticObjectId

from ..core.constants import Role, UserStatus
from ..models import utcnow
from ..models.user import User


class UserRepository:
    async def get_by_id(self, user_id: str | PydanticObjectId) -> User | None:
        try:
            return await User.get(PydanticObjectId(user_id))
        except Exception:  # noqa: BLE001 - identifiant invalide => absence
            return None

    async def get_by_email(self, email: str) -> User | None:
        return await User.find_one(User.email == email.strip().lower())

    async def email_exists(self, email: str) -> bool:
        return await User.find_one(User.email == email.strip().lower()) is not None

    async def save(self, user: User) -> User:
        user.updated_at = utcnow()
        await user.save()
        return user

    async def list_users(
        self,
        *,
        role: Role | None = None,
        status: UserStatus | None = None,
        email_contains: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[User], int]:
        query = User.find_all()
        if role is not None:
            query = query.find(User.role == role)
        if status is not None:
            query = query.find(User.status == status)
        if email_contains:
            query = query.find({"email": {"$regex": email_contains, "$options": "i"}})

        total = await query.count()
        items = await query.skip((page - 1) * page_size).limit(page_size).to_list()
        return items, total
