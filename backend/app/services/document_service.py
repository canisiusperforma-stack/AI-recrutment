"""Cas d'utilisation des documents : validation, stockage privé, versions."""

import uuid

from ..core.constants import DocumentType, Role
from ..core.exceptions import ForbiddenError, NotFoundError
from ..core.permissions import Permission, effective_permissions
from ..models.document import Document
from ..models.user import User
from ..modules.storage.presigned import document_url
from ..modules.storage.s3_client import store
from ..modules.storage.validation import validate_upload
from ..repositories.document_repo import DocumentRepository
from ..schemas.document import DocumentList, DocumentOut


class DocumentService:
    def __init__(self, documents: DocumentRepository | None = None) -> None:
        self.documents = documents or DocumentRepository()

    def _to_out(self, document: Document) -> DocumentOut:
        return DocumentOut(
            id=str(document.id),
            filename=document.filename,
            type=document.type,
            mime_type=document.mime_type,
            size=document.size,
            version=document.version,
            is_primary=document.is_primary,
            checksum=document.checksum,
            url=document_url(document.file_key),
            created_at=document.created_at,
        )

    async def upload(
        self,
        user: User,
        filename: str,
        declared_mime: str,
        data: bytes,
        document_type: DocumentType,
        is_primary: bool = False,
    ) -> DocumentOut:
        validated = validate_upload(filename, declared_mime, data)
        if is_primary:
            await self.documents.unset_primary(user.id, document_type)

        file_key = f"{user.id}/{uuid.uuid4().hex}{validated['extension']}"
        await store.put(file_key, data, validated["mime_type"])

        document = Document(
            owner_id=user.id,
            owner_type=user.role.value,
            type=document_type,
            filename=validated["filename"],
            mime_type=validated["mime_type"],
            size=validated["size"],
            checksum=validated["checksum"],
            file_key=file_key,
            version=await self.documents.next_version(user.id, document_type),
            is_primary=is_primary,
        )
        await document.insert()
        return self._to_out(document)

    async def list_for_user(self, user: User) -> DocumentList:
        items = await self.documents.list_for_owner(user.id)
        return DocumentList(items=[self._to_out(item) for item in items], total=len(items))

    async def get_for_user(self, user: User, document_id: str) -> Document:
        document = await self.documents.get(document_id)
        if document is None or document.deleted_at is not None:
            raise NotFoundError("Document introuvable")
        if document.owner_id != user.id and user.role != Role.ADMIN:
            # Un recruteur peut lire un document référencé par une de ses candidatures.
            from ..repositories.application_repo import ApplicationRepository

            applications = await ApplicationRepository().list(recruiter_id=str(user.id), page_size=500)
            linked = any(
                doc_id == document.id
                for application in applications[0]
                for doc_id in [
                    application.cv_document_id,
                    application.cover_letter_document_id,
                    *application.additional_document_ids,
                ]
                if doc_id is not None
            )
            if not linked:
                # Autoriser aussi les pièces jointes de messagerie pour les participants.
                from ..models.message import Message
                from ..models.conversation import Conversation
                msg = await Message.find_one({"attachments.document_id": str(document.id)})
                if msg is not None:
                    conv = await Conversation.get(msg.conversation_id)
                    if conv is None or user.id not in conv.participants:
                        raise ForbiddenError("Accès refusé à ce document")
                else:
                    raise ForbiddenError("Accès refusé à ce document")
        return document

    async def download(self, user: User, document_id: str) -> tuple[bytes, Document]:
        document = await self.get_for_user(user, document_id)
        return await store.get(document.file_key), document

    async def delete(self, user: User, document_id: str) -> None:
        document = await self.documents.get(document_id)
        if document is None or document.owner_id != user.id:
            raise ForbiddenError("Vous ne pouvez supprimer que vos documents")
        await store.delete(document.file_key)
        from ..models import utcnow

        document.deleted_at = utcnow()
        await document.save()

    @staticmethod
    def can_read(user: User) -> bool:
        return Permission.CV_READ in effective_permissions(
            user.role, user.extra_permissions, user.revoked_permissions
        )
