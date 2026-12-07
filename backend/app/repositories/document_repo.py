"""Accès données de la collection `documents`."""

from beanie import PydanticObjectId

from ..core.constants import DocumentType
from ..models.document import Document


def _oid(value: str | PydanticObjectId) -> PydanticObjectId | None:
    try:
        return PydanticObjectId(value)
    except Exception:  # noqa: BLE001
        return None


class DocumentRepository:
    async def get(self, document_id: str) -> Document | None:
        oid = _oid(document_id)
        if oid is None:
            return None
        return await Document.get(oid)

    async def get_by_file_key(self, file_key: str) -> Document | None:
        return await Document.find_one(Document.file_key == file_key, Document.deleted_at == None)

    async def list_for_owner(self, owner_id: PydanticObjectId, document_type: DocumentType | None = None) -> list[Document]:
        conditions = [Document.owner_id == owner_id, Document.deleted_at == None]
        if document_type is not None:
            conditions.append(Document.type == document_type)
        return await Document.find(*conditions).sort("-created_at").to_list()

    async def next_version(self, owner_id: PydanticObjectId, document_type: DocumentType) -> int:
        items = await Document.find(
            Document.owner_id == owner_id, Document.type == document_type
        ).to_list()
        return max((item.version for item in items), default=0) + 1

    async def unset_primary(self, owner_id: PydanticObjectId, document_type: DocumentType) -> None:
        items = await Document.find(
            Document.owner_id == owner_id,
            Document.type == document_type,
            Document.is_primary == True,
        ).to_list()
        for item in items:
            item.is_primary = False
            await item.save()
