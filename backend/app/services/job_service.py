"""Cas d'utilisation des offres d'emploi et de leur workflow."""

from datetime import datetime

from beanie import PydanticObjectId

from ..core.constants import EmploymentType, JobStatus, Role
from ..core.exceptions import ConflictError, ForbiddenError, NotFoundError
from ..core.permissions import Permission, effective_permissions
from ..models import as_utc
from ..models.job import Job, SalaryRange
from ..models.user import User
from ..repositories.category_repo import CategoryRepository, slugify
from ..repositories.job_repo import JobRepository
from ..repositories.saved_job_repo import SavedJobRepository
from ..schemas.job import JobCreate, JobList, JobOut, JobUpdate

_EDITABLE_STATUSES = {JobStatus.DRAFT, JobStatus.PENDING_REVIEW, JobStatus.PUBLISHED, JobStatus.SUSPENDED, JobStatus.EXPIRED}


class JobService:
    def __init__(
        self,
        jobs: JobRepository | None = None,
        saved: SavedJobRepository | None = None,
        categories: CategoryRepository | None = None,
    ) -> None:
        self.jobs = jobs or JobRepository()
        self.saved = saved or SavedJobRepository()
        self.categories = categories or CategoryRepository()

    # ---------- helpers ----------
    @staticmethod
    def _oid(value: str | None) -> PydanticObjectId | None:
        if not value:
            return None
        try:
            return PydanticObjectId(value)
        except Exception:  # noqa: BLE001
            return None

    def _can_manage(self, user: User, job: Job) -> bool:
        return user.role == Role.ADMIN or job.recruiter_id == user.id

    async def _to_out(self, job: Job, saved_ids: set[PydanticObjectId] | None = None) -> JobOut:
        await self.expire_if_needed(job)
        return JobOut(
            id=str(job.id),
            slug=job.slug,
            title=job.title,
            company_name=job.company_name,
            company_id=str(job.company_id) if job.company_id else None,
            department_id=str(job.department_id) if job.department_id else None,
            category_id=str(job.category_id) if job.category_id else None,
            recruiter_id=str(job.recruiter_id),
            description=job.description,
            responsibilities=job.responsibilities,
            required_skills=job.required_skills,
            education_level=job.education_level,
            experience_years=job.experience_years,
            location=job.location,
            remote=job.remote,
            employment_type=job.employment_type,
            salary=SalaryRange.model_validate(job.salary),
            status=job.status,
            published_at=job.published_at,
            closes_at=job.closes_at,
            applications_count=job.applications_count,
            views_count=job.views_count,
            created_at=job.created_at,
            updated_at=job.updated_at,
            saved=job.id in (saved_ids or set()),
        )

    async def expire_if_needed(self, job: Job) -> None:
        if job.status != JobStatus.PUBLISHED or job.closes_at is None:
            return
        closes_at = as_utc(job.closes_at)
        if closes_at is not None and closes_at < datetime.now(closes_at.tzinfo):
            job.status = JobStatus.EXPIRED
            await job.save()

    async def _unique_slug(self, title: str) -> str:
        base = slugify(title) or "offre"
        slug = base
        counter = 2
        while await self.jobs.slug_exists(slug):
            slug = f"{base}-{counter}"
            counter += 1
        return slug

    # ---------- CRUD ----------
    async def create(self, user: User, payload: JobCreate) -> JobOut:
        job = Job(
            title=payload.title,
            company_name=payload.company_name,
            slug=await self._unique_slug(payload.title),
            company_id=user.company_id,
            department_id=self._oid(payload.department_id),
            category_id=self._oid(payload.category_id),
            recruiter_id=user.id,
            description=payload.description,
            responsibilities=payload.responsibilities,
            required_skills=payload.required_skills,
            education_level=payload.education_level,
            experience_years=payload.experience_years,
            location=payload.location,
            remote=payload.remote,
            employment_type=payload.employment_type,
            salary=SalaryRange.model_validate(payload.salary.model_dump()),
            closes_at=payload.closes_at,
            status=JobStatus.DRAFT,
        )
        await self.jobs.save(job)
        return await self._to_out(job)

    async def update(self, user: User, job_id: str, payload: JobUpdate) -> JobOut:
        job = await self.jobs.get_by_id(job_id)
        if job is None:
            raise NotFoundError("Offre introuvable")
        if not self._can_manage(user, job):
            raise ForbiddenError("Vous ne pouvez modifier que vos propres offres")
        if job.status == JobStatus.ARCHIVED:
            raise ConflictError("Une offre archivée ne peut plus être modifiée")

        data = payload.model_dump(exclude_unset=True, exclude_none=True)
        if data.get("title") and data["title"] != job.title:
            job.slug = await self._unique_slug(data["title"])
        for field, value in data.items():
            if field in {"category_id", "department_id"}:
                value = self._oid(value)
            elif field == "salary":
                value = SalaryRange.model_validate(value)
            setattr(job, field, value)
        await self.jobs.save(job)
        return await self._to_out(job)

    async def change_status(self, user: User, job_id: str, target: JobStatus) -> JobOut:
        job = await self.jobs.get_by_id(job_id)
        if job is None:
            raise NotFoundError("Offre introuvable")
        if not self._can_manage(user, job):
            raise ForbiddenError("Vous ne pouvez gérer que vos propres offres")

        is_admin = user.role == Role.ADMIN
        allowed: dict[JobStatus, set[JobStatus]] = {
            JobStatus.DRAFT: {JobStatus.PENDING_REVIEW, JobStatus.SUSPENDED},
            JobStatus.PENDING_REVIEW: {JobStatus.DRAFT, JobStatus.SUSPENDED},
            JobStatus.SUSPENDED: {JobStatus.PUBLISHED, JobStatus.DRAFT},
            JobStatus.ARCHIVED: {
                JobStatus.DRAFT,
                JobStatus.PENDING_REVIEW,
                JobStatus.PUBLISHED,
                JobStatus.SUSPENDED,
                JobStatus.EXPIRED,
            },
            JobStatus.EXPIRED: {JobStatus.ARCHIVED},
            JobStatus.PUBLISHED: set(),
        }

        if target == JobStatus.PUBLISHED:
            # Publication supervisée par l'administrateur uniquement.
            if not is_admin or job.status not in {
                JobStatus.DRAFT,
                JobStatus.PENDING_REVIEW,
                JobStatus.SUSPENDED,
                JobStatus.EXPIRED,
            }:
                raise ConflictError(f"Transition {job.status.value} → {target.value} non autorisée")
        elif target == JobStatus.PENDING_REVIEW and not is_admin and job.status == JobStatus.SUSPENDED:
            raise ConflictError("Un RH ne peut soumettre qu'un brouillon en validation")
        elif job.status not in allowed.get(target, set()):
            raise ConflictError(f"Transition {job.status.value} → {target.value} non autorisée")

        job.status = target
        if target == JobStatus.PUBLISHED and job.published_at is None:
            job.published_at = datetime.now()
        await self.jobs.save(job)
        return await self._to_out(job)

    # ---------- lecture ----------
    async def search(
        self,
        *,
        user: User | None = None,
        query: str | None = None,
        status: JobStatus | None = JobStatus.PUBLISHED,
        category_id: str | None = None,
        department_id: str | None = None,
        employment_type: EmploymentType | None = None,
        location: str | None = None,
        remote: bool | None = None,
        experience_max: int | None = None,
        recruiter_id: str | None = None,
        sort: str = "recent",
        page: int = 1,
        page_size: int = 20,
    ) -> JobList:
        await self.jobs.expire_published_past_due()
        items, total = await self.jobs.search(
            query=query,
            status=status,
            category_id=category_id,
            department_id=department_id,
            employment_type=employment_type,
            location=location,
            remote=remote,
            experience_max=experience_max,
            recruiter_id=recruiter_id,
            sort=sort,
            page=page,
            page_size=page_size,
        )
        saved_ids = (
            await self.saved.list_job_ids(user.id) if user and user.role == Role.CANDIDATE else set()
        )
        outputs = [await self._to_out(item, saved_ids) for item in items]
        return JobList(
            items=outputs,
            total=total,
            page=page,
            page_size=page_size,
            pages=(total + page_size - 1) // page_size,
        )

    async def get_detail(self, job: Job, user: User | None = None) -> JobOut:
        if job.status != JobStatus.PUBLISHED and (user is None or not self._can_manage(user, job)):
            raise NotFoundError("Offre introuvable")
        job.views_count += 1
        await self.jobs.save(job)
        saved_ids = (
            await self.saved.list_job_ids(user.id) if user and user.role == Role.CANDIDATE else set()
        )
        return await self._to_out(job, saved_ids)

    async def toggle_save(self, user: User, job_id: str) -> bool:
        job = await self.jobs.get_by_id(job_id)
        if job is None or job.status != JobStatus.PUBLISHED:
            raise NotFoundError("Offre introuvable")
        oid = self._oid(job_id)
        if await self.saved.remove(user.id, oid):  # type: ignore[arg-type]
            return False
        await self.saved.add(user.id, oid)  # type: ignore[arg-type]
        return True

    async def remove_saved(self, user: User, job_id: str) -> bool:
        return await self.saved.remove(user.id, self._oid(job_id))  # type: ignore[arg-type]

    async def list_saved(self, user: User) -> JobList:
        ids = await self.saved.list_job_ids(user.id)
        jobs = [await self.jobs.get_by_id(str(oid)) for oid in ids]
        items = [await self._to_out(job, ids) for job in jobs if job is not None]
        return JobList(items=items, total=len(items), page=1, page_size=len(items) or 1, pages=1)

    @staticmethod
    def can_publish(user: User) -> bool:
        return Permission.JOBS_PUBLISH in effective_permissions(
            user.role, user.extra_permissions, user.revoked_permissions
        )
