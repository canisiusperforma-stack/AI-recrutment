"""Endpoints /api/v1/messages (complément REST à Socket.IO)."""

import uuid

from fastapi import APIRouter, File, UploadFile

from ...api.deps import CurrentUser
from ...core.constants import DocumentType
from ...models.document import Document
from ...modules.storage.s3_client import store
from ...modules.storage.validation import validate_chat_upload
from ...schemas.document import DocumentOut
from ...schemas.message import MessageCreate, MessageEdit, MessageOut, ReactionRequest
from ...services.document_service import DocumentService
from ...services.messaging_service import MessagingService

router = APIRouter(prefix="/messages", tags=["messages"])
_service = MessagingService()
_doc_service = DocumentService()


@router.post("/attachments/upload", response_model=DocumentOut, status_code=201, summary="Uploader une pièce jointe de chat")
async def upload_chat_attachment(user: CurrentUser, file: UploadFile = File(...)) -> DocumentOut:
    data = await file.read()
    validated = validate_chat_upload(file.filename or "fichier", file.content_type or "application/octet-stream", data)
    file_key = f"chat/{user.id}/{uuid.uuid4().hex}{validated['extension']}"
    await store.put(file_key, data, validated["mime_type"])
    document = Document(
        owner_id=user.id,
        owner_type=user.role.value,
        type=DocumentType.OTHER,
        filename=validated["filename"],
        mime_type=validated["mime_type"],
        size=validated["size"],
        checksum=validated["checksum"],
        file_key=file_key,
        version=await _doc_service.documents.next_version(user.id, DocumentType.OTHER),
        is_primary=False,
    )
    await document.insert()
    return _doc_service._to_out(document)


@router.post("/{conversation_id}", response_model=MessageOut, status_code=201, summary="Envoyer un message (REST)")
async def send_message(conversation_id: str, payload: MessageCreate, user: CurrentUser) -> MessageOut:
    return await _service.send_message(
        user,
        conversation_id,
        payload.body,
        payload.reply_to_id,
        payload.attachment_document_ids,
    )


@router.patch("/{message_id}", response_model=MessageOut, summary="Modifier un message")
async def edit_message(message_id: str, payload: MessageEdit, user: CurrentUser) -> MessageOut:
    return await _service.edit_message(user, message_id, payload.body)


@router.delete("/{message_id}", response_model=MessageOut, summary="Supprimer un message")
async def delete_message(message_id: str, user: CurrentUser) -> MessageOut:
    return await _service.delete_message(user, message_id)


@router.post("/{message_id}/reactions", response_model=MessageOut, summary="Ajouter/retirer une réaction")
async def react(message_id: str, payload: ReactionRequest, user: CurrentUser) -> MessageOut:
    return await _service.react(user, message_id, payload.emoji)
