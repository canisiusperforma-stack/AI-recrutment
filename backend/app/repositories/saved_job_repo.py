"""Accès données de la collection `saved_jobs`."""

from beanie import PydanticObjectId

from ..models.saved_job import SavedJob


class SavedJobRepository:
    async def get(self, user_id: PydanticObjectId, job_id: PydanticObjectId) -> SavedJob | None:
        return await SavedJob.find_one(SavedJob.user_id == user_id, SavedJob.job_id == job_id)

    async def add(self, user_id: PydanticObjectId, job_id: PydanticObjectId) -> bool:
        if await self.get(user_id, job_id):
            return False
        await SavedJob(user_id=user_id, job_id=job_id).insert()
        return True

    async def remove(self, user_id: PydanticObjectId, job_id: PydanticObjectId) -> bool:
        saved = await self.get(user_id, job_id)
        if saved is None:
            return False
        await saved.delete()
        return True

    async def list_job_ids(self, user_id: PydanticObjectId) -> set[PydanticObjectId]:
        items = await SavedJob.find(SavedJob.user_id == user_id).to_list()
        return {item.job_id for item in items}
