"""Historique des appels."""

from beanie import PydanticObjectId

from ..models import utcnow
from ..models.call import Call
from ..repositories.call_repo import CallRepository
from ..schemas.call import CallOut


class CallService:
    def __init__(self) -> None:
        self.repo = CallRepository()

    @staticmethod
    def _to_out(call: Call) -> CallOut:
        return CallOut(
            id=str(call.id),
            conversation_id=str(call.conversation_id),
            caller_id=str(call.caller_id),
            callee_ids=[str(value) for value in call.callee_ids],
            type=call.type,
            status=call.status,
            started_at=call.started_at,
            ended_at=call.ended_at,
            duration_seconds=call.duration_seconds,
            created_at=call.created_at,
        )

    async def create(self, conversation_id: str, caller_id: str, callee_ids: list[str], call_type: str) -> CallOut:
        call = Call(
            conversation_id=PydanticObjectId(conversation_id),
            caller_id=PydanticObjectId(caller_id),
            callee_ids=[PydanticObjectId(value) for value in callee_ids],
            type=call_type,
            status="RINGING",
        )
        await call.insert()
        return self._to_out(call)

    async def update_status(self, call_id: str, status: str) -> CallOut | None:
        call = await self.repo.get(call_id)
        if not call:
            return None
        call.status = status
        now = utcnow()
        if status == "ACCEPTED":
            call.started_at = now
        if status in {"ENDED", "REJECTED", "MISSED"}:
            call.ended_at = now
            if call.started_at:
                call.duration_seconds = max(0, int((now - call.started_at).total_seconds()))
        await call.save()
        return self._to_out(call)

    async def list_for_user(self, user_id: str) -> list[CallOut]:
        calls = await self.repo.list_for_user(PydanticObjectId(user_id))
        return [self._to_out(call) for call in calls]
