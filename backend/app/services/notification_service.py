"""Événements de notification (candidature reçue, changement de statut).

Les événements sont persistés dans MongoDB. Le gateway Socket.IO diffusera
ensuite `notify:new` sur la room `user:{id}` lors de l'étape temps réel.
"""

import logging

from beanie import PydanticObjectId

from ..repositories.notification_repo import NotificationRepository
from ..schemas.notification import NotificationOut

logger = logging.getLogger(__name__)


class NotificationService:
    def __init__(self, notifications: NotificationRepository | None = None) -> None:
        self.notifications = notifications or NotificationRepository()

    async def emit(
        self,
        user_id: PydanticObjectId,
        type: str,
        title: str,
        body: str,
        data: dict | None = None,
    ) -> NotificationOut:
        notification = await self.notifications.create(
            user_id=user_id, type=type, title=title, body=body, data=data
        )
        logger.info("EVENT notify:new user:%s type:%s", user_id, type)
        return NotificationOut(
            id=str(notification.id),
            type=notification.type,
            title=notification.title,
            body=notification.body,
            data=notification.data,
            read_at=notification.read_at,
            created_at=notification.created_at,
        )

    async def application_submitted(
        self, recruiter_id: PydanticObjectId, candidate_name: str, job_title: str, application_id: PydanticObjectId
    ) -> None:
        await self.emit(
            recruiter_id,
            "NEW_APPLICATION",
            "Nouvelle candidature reçue",
            f"{candidate_name} a postulé à « {job_title} »",
            {"application_id": str(application_id), "job_title": job_title},
        )

    async def status_changed(
        self, candidate_user_id: PydanticObjectId, status: str, job_title: str, application_id: PydanticObjectId
    ) -> None:
        await self.emit(
            candidate_user_id,
            "APPLICATION_STATUS",
            "Mise à jour de votre candidature",
            f"Votre candidature à « {job_title} » est maintenant : {status}",
            {"application_id": str(application_id), "status": status},
        )

    async def list_for_user(self, user_id: PydanticObjectId, limit: int = 30) -> list[NotificationOut]:
        items = await self.notifications.list_for_user(user_id, limit)
        return [
            NotificationOut(
                id=str(item.id),
                type=item.type,
                title=item.title,
                body=item.body,
                data=item.data,
                read_at=item.read_at,
                created_at=item.created_at,
            )
            for item in items
        ]

    async def mark_read(self, notification_id: str, user_id: PydanticObjectId) -> bool:
        return await self.notifications.mark_read(notification_id, user_id)
