"""Accès données de la collection `jobs`."""

from beanie import PydanticObjectId

from ..core.constants import EmploymentType, JobStatus
from ..models.job import Job


def _oid(value: str | None) -> PydanticObjectId | None:
    if not value:
        return None
    try:
        return PydanticObjectId(value)
    except Exception:  # noqa: BLE001
        return None


class JobRepository:
    async def get_by_id(self, job_id: str) -> Job | None:
        oid = _oid(job_id)
        if oid is None:
            return None
        return await Job.get(oid)

    async def get_by_slug(self, slug: str) -> Job | None:
        return await Job.find_one(Job.slug == slug)

    async def slug_exists(self, slug: str) -> bool:
        return await Job.find_one(Job.slug == slug) is not None

    async def save(self, job: Job) -> Job:
        await job.save()
        return job

    async def expire_published_past_due(self) -> int:
        from ..models import utcnow

        result = await Job.find(
            Job.status == JobStatus.PUBLISHED,
            Job.closes_at != None,
            Job.closes_at < utcnow(),
        ).update_many({"$set": {"status": JobStatus.EXPIRED.value}})
        return result.modified_count

    async def search(
        self,
        *,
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
    ) -> tuple[list[Job], int]:
        conditions = []
        if status is not None:
            conditions.append(Job.status == status)

        category = _oid(category_id)
        department = _oid(department_id)
        recruiter = _oid(recruiter_id)
        if category_id and category is None:
            return [], 0
        if department_id and department is None:
            return [], 0
        if recruiter_id and recruiter is None:
            return [], 0
        if category is not None:
            conditions.append(Job.category_id == category)
        if department is not None:
            conditions.append(Job.department_id == department)
        if recruiter is not None:
            conditions.append(Job.recruiter_id == recruiter)
        if employment_type is not None:
            conditions.append(Job.employment_type == employment_type)
        if remote is not None:
            conditions.append(Job.remote == remote)
        if experience_max is not None:
            conditions.append(Job.experience_years <= experience_max)
        if location:
            conditions.append({"location": {"$regex": location, "$options": "i"}})
        if query:
            pattern = {"$regex": query, "$options": "i"}
            conditions.append(
                {
                    "$or": [
                        {"title": pattern},
                        {"description": pattern},
                        {"required_skills": pattern},
                    ]
                }
            )

        found = Job.find(*conditions) if conditions else Job.find_all()
        total = await found.count()

        found = found.sort("-salary.max" if sort == "salary" else "-published_at")

        items = await found.skip((page - 1) * page_size).limit(page_size).to_list()
        return items, total
