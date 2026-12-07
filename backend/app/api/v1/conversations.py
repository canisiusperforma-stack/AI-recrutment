"""Endpoints /api/v1/conversations."""

from fastapi import APIRouter, Query

from ...api.deps import CurrentUser
from ...schemas.conversation import (
    ConversationCreate,
    ConversationList,
    ConversationOut,
    ParticipantOut,
)
from ...schemas.message import MessageList
from ...services.messaging_service import MessagingService

router = APIRouter(prefix="/conversations", tags=["conversations"])
_service = MessagingService()


@router.post("/", response_model=ConversationOut, status_code=201, summary="Créer ou récupérer une conversation")
async def create_conversation(payload: ConversationCreate, user: CurrentUser) -> ConversationOut:
    return await _service.create_or_get(user, payload.participant_id)


@router.get("/", response_model=ConversationList, summary="Lister mes conversations")
async def list_conversations(user: CurrentUser) -> ConversationList:
    return await _service.list_conversations(user)


@router.get("/users/search", response_model=list[ParticipantOut], summary="Rechercher un utilisateur pour discuter")
async def search_users(user: CurrentUser, q: str = Query(min_length=2)) -> list[ParticipantOut]:
    return await _service.search_users(user, q)


@router.get("/{conversation_id}/messages", response_model=MessageList, summary="Historique des messages")
async def list_messages(
    conversation_id: str,
    user: CurrentUser,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
) -> MessageList:
    return await _service.list_messages(user, conversation_id, page, page_size)


@router.post("/{conversation_id}/read", summary="Marquer comme lus")
async def mark_read(conversation_id: str, user: CurrentUser) -> dict:
    return {"updated": await _service.mark_read(user, conversation_id)}
