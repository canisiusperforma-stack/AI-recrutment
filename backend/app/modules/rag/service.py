"""Service RAG : indexation et recherche contextualisée avec contrôle d'accès."""

from __future__ import annotations

from typing import Any

from ...core.constants import Role
from ...models.user import User
from ...repositories.application_repo import ApplicationRepository
from ...repositories.document_repo import DocumentRepository
from ...repositories.job_repo import JobRepository
from ..ai.extraction import extract_text
from ..storage.s3_client import store
from .chunking import chunk_text
from .store import rag_store


class RAGService:
    def __init__(self) -> None:
        self.jobs = JobRepository()
        self.documents = DocumentRepository()
        self.applications = ApplicationRepository()

    def backend(self) -> str:
        return rag_store.backend_name

    async def index_job(self, job_id: str) -> int:
        job = await self.jobs.get_by_id(job_id)
        if not job:
            return 0
        rag_store.delete_by_source(f"job:{job.id}")
        text = "\n".join([
            f"Titre: {job.title}",
            f"Entreprise: {job.company_name}",
            f"Lieu: {job.location}",
            f"Type: {job.employment_type.value}",
            f"Description: {job.description}",
            f"Compétences requises: {', '.join(job.required_skills)}",
            f"Compétences bonus: {', '.join(job.nice_to_have_skills)}",
            f"Salaire min: {getattr(job, 'salary_min', None)}",
            f"Salaire max: {getattr(job, 'salary_max', None)}",
        ])
        chunks = [
            {
                "id": f"job:{job.id}:{i}",
                "text": chunk,
                "metadata": {
                    "source_type": "job",
                    "source_id": f"job:{job.id}",
                    "job_id": str(job.id),
                    "owner_id": str(job.recruiter_id),
                    "visibility": "public",  # offres visibles aux candidats
                    "title": job.title,
                },
            }
            for i, chunk in enumerate(chunk_text(text))
        ]
        rag_store.upsert(chunks)
        return len(chunks)

    async def index_document(self, document_id: str) -> int:
        doc = await self.documents.get(document_id)
        if not doc or doc.deleted_at is not None:
            return 0
        data = await store.get(doc.file_key)
        text = extract_text(doc.filename, doc.mime_type, data)
        rag_store.delete_by_source(f"doc:{doc.id}")
        chunks = [
            {
                "id": f"doc:{doc.id}:{i}",
                "text": chunk,
                "metadata": {
                    "source_type": "cv",
                    "source_id": f"doc:{doc.id}",
                    "document_id": str(doc.id),
                    "owner_id": str(doc.owner_id),
                    "visibility": "private",
                    "filename": doc.filename,
                },
            }
            for i, chunk in enumerate(chunk_text(text))
        ]
        rag_store.upsert(chunks)
        return len(chunks)

    async def search(self, user: User, query: str, k: int = 5) -> list[dict[str, Any]]:
        # Injecte des documents utiles selon le rôle.
        await self._ensure_indexes(user)
        if user.role == Role.CANDIDATE:
            # jobs publics + propres documents seulement
            results = rag_store.search(query, k=k * 2)
            filtered = []
            for r in results:
                md = r["metadata"]
                if md.get("source_type") == "job" or md.get("source_type") == "cv" and md.get("owner_id") == str(user.id):
                    filtered.append(r)
            return filtered[:k]

        # RH/Admin : jobs + CV des candidatures accessibles
        results = rag_store.search(query, k=k * 2)
        if user.role == Role.ADMIN:
            return results[:k]

        # RH : uniquement ses jobs et candidats liés à ses candidatures
        allowed_candidate_ids = await self._rh_candidate_ids(user)
        allowed_job_ids = await self._rh_job_ids(user)
        filtered = []
        for r in results:
            md = r["metadata"]
            if md.get("source_type") == "job" and md.get("owner_id") == str(user.id) or md.get("source_type") == "cv" and md.get("owner_id") in allowed_candidate_ids or md.get("source_type") == "job" and md.get("job_id") in allowed_job_ids:
                filtered.append(r)
        return filtered[:k]

    async def _ensure_indexes(self, user: User) -> None:
        # Indexation légère à la demande (démo) : jobs publics + docs utilisateur.
        jobs = await self.jobs.list_public(page=1, page_size=20)
        for job in jobs[0][:10]:
            if not rag_store.search(job.title, k=1, where={"source_id": f"job:{job.id}"}):
                try:
                    await self.index_job(str(job.id))
                except Exception:  # noqa: BLE001, S110
                    pass
        # index own CVs for candidate
        if user.role == Role.CANDIDATE:
            docs = await self.documents.list_for_owner(user.id)  # type: ignore[arg-type]
            for doc in docs[:5]:
                if not rag_store.search(doc.filename, k=1, where={"source_id": f"doc:{doc.id}"}):
                    try:
                        await self.index_document(str(doc.id))
                    except Exception:  # noqa: BLE001, S110
                        pass

    async def _rh_candidate_ids(self, user: User) -> set[str]:
        apps, _ = await self.applications.list(recruiter_id=str(user.id), page_size=200)
        return {str(a.candidate_id) for a in apps}

    async def _rh_job_ids(self, user: User) -> set[str]:
        jobs = await self.jobs.list_for_recruiter(user.id, page=1, page_size=200)  # type: ignore[arg-type]
        return {str(j.id) for j in jobs[0]}
