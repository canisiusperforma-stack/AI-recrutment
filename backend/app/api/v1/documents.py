"""Endpoints /api/v1/documents — upload privé et téléchargement sécurisé."""

from fastapi import APIRouter, File, Form, Response, UploadFile

from ...api.deps import CurrentUser
from ...core.constants import DocumentType
from ...core.exceptions import NotFoundError
from ...modules.storage.s3_client import store
from ...repositories.document_repo import DocumentRepository
from ...schemas.document import DocumentList, DocumentOut
from ...services.document_service import DocumentService

router = APIRouter(prefix="/documents", tags=["documents"])

_service = DocumentService()
_documents = DocumentRepository()


@router.post("/upload", response_model=DocumentOut, status_code=201, summary="Déposer un document")
async def upload_document(
    user: CurrentUser,
    file: UploadFile = File(...),
    document_type: DocumentType = Form(DocumentType.OTHER),
    is_primary: bool = Form(False),
) -> DocumentOut:
    data = await file.read()
    return await _service.upload(
        user,
        file.filename or "document",
        file.content_type or "application/octet-stream",
        data,
        document_type,
        is_primary,
    )


@router.get("/", response_model=DocumentList, summary="Mes documents")
async def list_documents(user: CurrentUser) -> DocumentList:
    return await _service.list_for_user(user)


@router.get("/file/{file_path:path}", summary="Servir un fichier local (stockage dev)")
async def serve_local_file(file_path: str, user: CurrentUser) -> Response:
    document = await _documents.get_by_file_key(file_path)
    if document is None:
        raise NotFoundError("Fichier introuvable")
    await _service.get_for_user(user, str(document.id))
    data = await store.get(file_path)
    return Response(content=data, media_type=document.mime_type)


@router.get("/{document_id}/download", summary="Télécharger un document")
async def download_document(document_id: str, user: CurrentUser) -> Response:
    data, document = await _service.download(user, document_id)
    return Response(
        content=data,
        media_type=document.mime_type,
        headers={"Content-Disposition": f'attachment; filename="{document.filename}"'},
    )


@router.delete("/{document_id}", status_code=204, summary="Supprimer un document")
async def delete_document(document_id: str, user: CurrentUser) -> Response:
    await _service.delete(user, document_id)
    return Response(status_code=204)
