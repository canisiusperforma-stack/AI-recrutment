"""Endpoints /api/v1/applications — candidatures et workflow."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ...api.deps import CurrentUser, require_permissions
from ...core.constants import ApplicationStatus
from ...core.permissions import Permission
from ...models.user import User
from ...schemas.application import (
    ApplicationCreate,
    ApplicationList,
    ApplicationOut,
    CommentRequest,
    StatusChangeRequest,
)
from ...services.application_service import ApplicationService

router = APIRouter(prefix="/applications", tags=["applications"])

_service = ApplicationService()
Recruiter = Annotated[User, Depends(require_permissions(Permission.APPLICATIONS_WRITE))]


@router.post("/", response_model=ApplicationOut, status_code=201, summary="Postuler à une offre")
async def apply(payload: ApplicationCreate, user: CurrentUser) -> ApplicationOut:
    return await _service.apply(user, payload)


@router.get("/", response_model=ApplicationList, summary="Mes candidatures / candidatures reçues")
async def list_applications(
    user: CurrentUser,
    status: ApplicationStatus | None = None,
    job_id: str | None = None,
    q: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> ApplicationList:
    if user.role == "CANDIDATE":
        return await _service.list_for_candidate(user, status, page, page_size)
    return await _service.list_for_recruiter(
        user, status=status, job_id=job_id, query=q, page=page, page_size=page_size
    )


@router.get("/stats", summary="Statistiques des candidatures")
async def stats(user: CurrentUser) -> dict:
    if user.role == "CANDIDATE":
        return await _service.candidate_stats(user)
    return await _service.recruiter_stats(user)


@router.get("/{application_id}", response_model=ApplicationOut, summary="Détail d'une candidature")
async def get_application(application_id: str, user: CurrentUser) -> ApplicationOut:
    return await _service.get_for_user(application_id, user)


@router.patch("/{application_id}/status", response_model=ApplicationOut, summary="Changer le statut")
async def change_status(
    application_id: str, payload: StatusChangeRequest, user: Recruiter
) -> ApplicationOut:
    return await _service.change_status(user, application_id, payload.status, payload.note)


@router.post("/{application_id}/comments", response_model=ApplicationOut, summary="Commentaire interne")
async def add_comment(
    application_id: str, payload: CommentRequest, user: Recruiter
) -> ApplicationOut:
    return await _service.add_comment(user, application_id, payload.text)
