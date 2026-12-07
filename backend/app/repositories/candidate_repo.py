"""Accès données de la collection `candidates`."""

from beanie import PydanticObjectId

from ..models import utcnow
from ..models.candidate import Candidate
from ..schemas.auth import UpdateProfileRequest


class CandidateRepository:
    async def get_by_user_id(self, user_id: PydanticObjectId) -> Candidate | None:
        return await Candidate.find_one(Candidate.user_id == user_id)

    async def create(
        self,
        *,
        user_id: PydanticObjectId,
        first_name: str,
        last_name: str,
        company_id: PydanticObjectId | None = None,
    ) -> Candidate:
        candidate = Candidate(
            user_id=user_id,
            first_name=first_name,
            last_name=last_name,
            company_id=company_id,
        )
        await candidate.insert()
        return candidate

    async def update(self, candidate: Candidate, payload: UpdateProfileRequest) -> Candidate:
        data = payload.model_dump(exclude_unset=True, exclude_none=True)
        field_map = {
            "phone_number": "phone",
            "bio": "summary",
        }
        allowed = {"first_name", "last_name", "phone", "location", "headline", "summary", "skills"}
        for field, value in data.items():
            target = field_map.get(field, field)
            if target not in allowed:
                continue
            setattr(candidate, target, value)
        candidate.updated_at = utcnow()
        await candidate.save()
        return candidate
