"""Accès données de la collection `interviews`."""

from beanie import PydanticObjectId

from ..models.interview import Interview


class InterviewRepository:
    async def list(self, recruiter_id: PydanticObjectId | None = None) -> list[Interview]:
        query = (
            Interview.find(Interview.recruiter_id == recruiter_id)
            if recruiter_id
            else Interview.find_all()
        )
        return await query.sort("+scheduled_at").to_list()

    async def get(self, interview_id: str) -> Interview | None:
        try:
            return await Interview.get(PydanticObjectId(interview_id))
        except Exception:  # noqa: BLE001
            return None
