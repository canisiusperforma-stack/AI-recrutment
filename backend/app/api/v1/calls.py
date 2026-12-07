"""Endpoints /api/v1/calls — historique d'appels."""

from fastapi import APIRouter

from ...api.deps import CurrentUser
from ...schemas.call import CallOut
from ...services.call_service import CallService

router = APIRouter(prefix="/calls", tags=["calls"])
_service = CallService()


@router.get("/", response_model=list[CallOut], summary="Historique de mes appels")
async def list_calls(user: CurrentUser) -> list[CallOut]:
    return await _service.list_for_user(str(user.id))
