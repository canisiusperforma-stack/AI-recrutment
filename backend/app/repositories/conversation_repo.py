"""Accès données `conversations`."""

from beanie import PydanticObjectId

from ..models.conversation import Conversation


def _oid(value: str) -> PydanticObjectId | None:
    try:
        return PydanticObjectId(value)
    except Exception:  # noqa: BLE001
        return None


def participant_key(user_a: str, user_b: str) -> str:
    return ":".join(sorted([user_a, user_b]))


class ConversationRepository:
    async def get(self, conversation_id: str) -> Conversation | None:
        oid = _oid(conversation_id)
        return await Conversation.get(oid) if oid else None

    async def get_by_key(self, key: str) -> Conversation | None:
        return await Conversation.find_one(Conversation.participant_key == key)

    async def list_for_user(self, user_id: PydanticObjectId) -> list[Conversation]:
        return await Conversation.find(Conversation.participants == user_id).sort("-updated_at").to_list()

    async def create(self, user_a: PydanticObjectId, user_b: PydanticObjectId) -> Conversation:
        key = participant_key(str(user_a), str(user_b))
        existing = await self.get_by_key(key)
        if existing:
            return existing
        conversation = Conversation(
            participants=[user_a, user_b],
            participant_key=key,
            created_by=user_a,
        )
        await conversation.insert()
        return conversation
