"""Endpoints /api/v1/interviews — planification et suivi."""

from fastapi import APIRouter, Query

from ...api.deps import CurrentUser
from ...schemas.application import InterviewCreate, InterviewOut
from ...services.interview_service import InterviewService

router = APIRouter(prefix="/interviews", tags=["interviews"])
_service = InterviewService()


@router.post("/", response_model=InterviewOut, status_code=201, summary="Planifier un entretien")
async def schedule(payload: InterviewCreate, user: CurrentUser) -> InterviewOut:
    return await _service.schedule(user, payload)


@router.get("/", response_model=list[InterviewOut], summary="Liste des entretiens")
async def list_interviews(user: CurrentUser) -> list[InterviewOut]:
    return await _service.list(user)


@router.patch("/{interview_id}", response_model=InterviewOut, summary="Changer le statut d'un entretien")
async def set_status(
    interview_id: str, user: CurrentUser, status: str = Query(pattern="^(SCHEDULED|COMPLETED|CANCELLED)$")
) -> InterviewOut:
    return await _service.set_status(user, interview_id, status)
