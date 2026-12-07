"""Endpoints /api/v1/notifications — notifications internes."""

from fastapi import APIRouter

from ...api.deps import CurrentUser
from ...schemas.notification import NotificationOut
from ...services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["notifications"])
_service = NotificationService()


@router.get("/", response_model=list[NotificationOut], summary="Mes notifications")
async def list_notifications(user: CurrentUser) -> list[NotificationOut]:
    return await _service.list_for_user(user.id)


@router.post("/{notification_id}/read", summary="Marquer comme lue")
async def mark_read(notification_id: str, user: CurrentUser) -> dict:
    return {"read": await _service.mark_read(notification_id, user.id)}
