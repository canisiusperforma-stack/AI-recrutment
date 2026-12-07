"""Accès données `messages`."""

from beanie import PydanticObjectId

from ..models.message import Message


def _oid(value: str) -> PydanticObjectId | None:
    try:
        return PydanticObjectId(value)
    except Exception:  # noqa: BLE001
        return None


class MessageRepository:
    async def get(self, message_id: str) -> Message | None:
        oid = _oid(message_id)
        return await Message.get(oid) if oid else None

    async def list(
        self, conversation_id: PydanticObjectId, page: int = 1, page_size: int = 50
    ) -> tuple[list[Message], int]:
        query = Message.find(Message.conversation_id == conversation_id)
        total = await query.count()
        # newest first for pagination, then reverse for UI
        items = await query.sort("-created_at").skip((page - 1) * page_size).limit(page_size).to_list()
        return list(reversed(items)), total

    async def unread_count(self, conversation_id: PydanticObjectId, user_id: str) -> int:
        return await Message.find(
            Message.conversation_id == conversation_id,
            Message.sender_id != PydanticObjectId(user_id),
            {"read_by": {"$ne": user_id}},
            Message.deleted_at == None,
        ).count()
