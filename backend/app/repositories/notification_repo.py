"""Accès données de la collection `notifications`."""

from beanie import PydanticObjectId

from ..models.notification import Notification


class NotificationRepository:
    async def create(
        self,
        *,
        user_id: PydanticObjectId,
        type: str,
        title: str,
        body: str,
        data: dict | None = None,
    ) -> Notification:
        notification = Notification(
            user_id=user_id,
            type=type,
            title=title,
            body=body,
            data=data or {},
        )
        await notification.insert()
        return notification

    async def list_for_user(self, user_id: PydanticObjectId, limit: int = 30) -> list[Notification]:
        return await Notification.find(Notification.user_id == user_id).sort("-created_at").limit(limit).to_list()

    async def mark_read(self, notification_id: str, user_id: PydanticObjectId) -> bool:
        from ..models import utcnow

        try:
            notification = await Notification.get(PydanticObjectId(notification_id))
        except Exception:  # noqa: BLE001
            return False
        if notification is None or notification.user_id != user_id:
            return False
        notification.read_at = utcnow()
        await notification.save()
        return True
