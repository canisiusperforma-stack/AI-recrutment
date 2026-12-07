"""Accès données de la collection `applications`."""

from beanie import PydanticObjectId

from ..core.constants import ApplicationStatus
from ..models.application import Application


def _oid(value: str | None) -> PydanticObjectId | None:
    if not value:
        return None
    try:
        return PydanticObjectId(value)
    except Exception:  # noqa: BLE001
        return None


class ApplicationRepository:
    async def get(self, application_id: str) -> Application | None:
        oid = _oid(application_id)
        if oid is None:
            return None
        return await Application.get(oid)

    async def get_pair(self, job_id: PydanticObjectId, candidate_id: PydanticObjectId) -> Application | None:
        return await Application.find_one(
            Application.job_id == job_id, Application.candidate_id == candidate_id
        )

    async def list(
        self,
        *,
        candidate_id: str | None = None,
        job_id: str | None = None,
        recruiter_id: str | None = None,
        status: ApplicationStatus | None = None,
        query: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Application], int]:
        conditions = []
        for field, value in (
            (Application.candidate_id, candidate_id),
            (Application.job_id, job_id),
            (Application.recruiter_id, recruiter_id),
        ):
            oid = _oid(value)
            if value and oid is None:
                return [], 0
            if oid is not None:
                conditions.append(field == oid)
        if status is not None:
            conditions.append(Application.status == status)
        # La recherche textuelle est faite côté service (jointures job/candidat).
        found = Application.find(*conditions) if conditions else Application.find_all()
        total = await found.count()
        items = await found.sort("-created_at").skip((page - 1) * page_size).limit(page_size).to_list()
        return items, total
