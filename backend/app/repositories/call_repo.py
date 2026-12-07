"""Accès données `calls`."""

from beanie import PydanticObjectId

from ..models.call import Call


class CallRepository:
    async def get(self, call_id: str) -> Call | None:
        try:
            return await Call.get(PydanticObjectId(call_id))
        except Exception:  # noqa: BLE001
            return None

    async def list_for_user(self, user_id: PydanticObjectId) -> list[Call]:
        return await Call.find(
            {"$or": [{"caller_id": user_id}, {"callee_ids": user_id}]}
        ).sort("-created_at").limit(100).to_list()
