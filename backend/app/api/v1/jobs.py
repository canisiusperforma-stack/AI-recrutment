"""Endpoints /api/v1/jobs — offres, workflow et favoris."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ...api.deps import OptionalUser, require_permissions
from ...core.constants import EmploymentType, JobStatus, Role
from ...core.exceptions import NotFoundError
from ...core.permissions import Permission
from ...models.user import User
from ...repositories.job_repo import JobRepository
from ...schemas.job import JobCreate, JobList, JobOut, JobUpdate
from ...services.job_service import JobService

router = APIRouter(prefix="/jobs", tags=["jobs"])

_service = JobService()
_repo = JobRepository()

RhUser = Annotated[User, Depends(require_permissions(Permission.JOBS_WRITE))]
Publisher = Annotated[User, Depends(require_permissions(Permission.JOBS_PUBLISH))]
Saver = Annotated[User, Depends(require_permissions(Permission.SAVED_JOBS_WRITE))]


@router.get("/", response_model=JobList, summary="Rechercher des offres (publiques)")
async def search_jobs(
    user: OptionalUser,
    q: str | None = None,
    status: JobStatus | None = None,
    category_id: str | None = None,
    department_id: str | None = None,
    employment_type: EmploymentType | None = None,
    location: str | None = None,
    remote: bool | None = None,
    experience_max: int | None = Query(default=None, ge=0, le=50),
    sort: str = Query(default="recent", pattern="^(recent|salary)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> JobList:
    # Par défaut, seules les offres publiées sont visibles. Un RH/admin peut
    # explicitement demander un autre statut via le paramètre `status`.
    effective_status = status or JobStatus.PUBLISHED
    if user is None or user.role == Role.CANDIDATE:
        effective_status = JobStatus.PUBLISHED
    return await _service.search(
        user=user,
        query=q,
        status=effective_status,
        category_id=category_id,
        department_id=department_id,
        employment_type=employment_type,
        location=location,
        remote=remote,
        experience_max=experience_max,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/mine", response_model=JobList, summary="Mes offres (RH)")
async def my_jobs(user: RhUser, page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)) -> JobList:
    return await _service.search(
        user=user,
        status=None,
        recruiter_id=str(user.id),
        page=page,
        page_size=page_size,
    )


@router.get("/saved", response_model=JobList, summary="Offres sauvegardées (candidat)")
async def saved_jobs(user: Saver) -> JobList:
    return await _service.list_saved(user)


@router.get("/slug/{slug}", response_model=JobOut, summary="Détail d'une offre par slug")
async def job_by_slug(slug: str, user: OptionalUser) -> JobOut:
    job = await _repo.get_by_slug(slug)
    if job is None:
        raise NotFoundError("Offre introuvable")
    return await _service.get_detail(job, user)


@router.post("/", response_model=JobOut, status_code=201, summary="Créer une offre")
async def create_job(payload: JobCreate, user: RhUser) -> JobOut:
    return await _service.create(user, payload)


@router.get("/{job_id}", response_model=JobOut, summary="Détail d'une offre")
async def get_job(job_id: str, user: OptionalUser) -> JobOut:
    job = await _repo.get_by_id(job_id)
    if job is None:
        raise NotFoundError("Offre introuvable")
    return await _service.get_detail(job, user)


@router.patch("/{job_id}", response_model=JobOut, summary="Modifier une offre")
async def update_job(job_id: str, payload: JobUpdate, user: RhUser) -> JobOut:
    return await _service.update(user, job_id, payload)


@router.post("/{job_id}/submit", response_model=JobOut, summary="Soumettre une offre à validation")
async def submit_job(job_id: str, user: RhUser) -> JobOut:
    return await _service.change_status(user, job_id, JobStatus.PENDING_REVIEW)


@router.post("/{job_id}/publish", response_model=JobOut, summary="Publier une offre (admin)")
async def publish_job(job_id: str, user: Publisher) -> JobOut:
    return await _service.change_status(user, job_id, JobStatus.PUBLISHED)


@router.post("/{job_id}/suspend", response_model=JobOut, summary="Suspendre une offre")
async def suspend_job(job_id: str, user: RhUser) -> JobOut:
    return await _service.change_status(user, job_id, JobStatus.SUSPENDED)


@router.post("/{job_id}/archive", response_model=JobOut, summary="Archiver une offre")
async def archive_job(job_id: str, user: RhUser) -> JobOut:
    return await _service.change_status(user, job_id, JobStatus.ARCHIVED)


@router.post("/{job_id}/save", summary="Sauvegarder une offre")
async def save_job(job_id: str, user: Saver) -> dict:
    saved = await _service.toggle_save(user, job_id)
    return {"saved": saved}


@router.delete("/{job_id}/save", summary="Retirer des favoris")
async def unsave_job(job_id: str, user: Saver) -> dict:
    await _service.remove_saved(user, job_id)
    return {"saved": False}
