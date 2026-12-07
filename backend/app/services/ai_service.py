"""Orchestration IA : extraction CV + matching explicable."""

from __future__ import annotations

from beanie import PydanticObjectId

from ..core.constants import DocumentType, Role
from ..core.exceptions import ForbiddenError, NotFoundError
from ..models import utcnow
from ..models.cv_analysis import CVAnalysis
from ..models.user import User
from ..modules.ai.extraction import extract_text, parse_profile
from ..modules.ai.matching import compute_match
from ..modules.storage.s3_client import store
from ..repositories.application_repo import ApplicationRepository
from ..repositories.document_repo import DocumentRepository
from ..repositories.job_repo import JobRepository
from ..schemas.ai import (
    CVAnalysisOut,
    CVValidationRequest,
    ExtractedProfile,
    MatchExplanation,
    MatchResultOut,
)


class AIService:
    def __init__(self) -> None:
        self.documents = DocumentRepository()
        self.applications = ApplicationRepository()
        self.jobs = JobRepository()

    async def _get_document(self, document_id: str):
        doc = await self.documents.get(document_id)
        if doc is None or doc.deleted_at is not None:
            raise NotFoundError("Document introuvable")
        return doc

    def _can_access_doc(self, user: User, doc) -> bool:
        return user.role == Role.ADMIN or doc.owner_id == user.id or user.role == Role.RH

    def _to_out(self, analysis: CVAnalysis) -> CVAnalysisOut:
        return CVAnalysisOut(
            id=str(analysis.id),
            document_id=str(analysis.document_id),
            candidate_id=str(analysis.candidate_id),
            status=analysis.status,
            source_filename=analysis.source_filename,
            source_mime_type=analysis.source_mime_type,
            extracted_text_preview=(analysis.extracted_text or "")[:500],
            extracted=ExtractedProfile(**(analysis.extracted or {})),
            validated=ExtractedProfile(**analysis.validated) if analysis.validated else None,
            validated_by=str(analysis.validated_by) if analysis.validated_by else None,
            validated_at=analysis.validated_at,
            error=analysis.error,
            created_at=analysis.created_at,
            updated_at=analysis.updated_at,
        )

    async def get_analysis(self, user: User, document_id: str) -> CVAnalysisOut:
        analysis = await CVAnalysis.find_one(CVAnalysis.document_id == PydanticObjectId(document_id))
        if analysis is None:
            raise NotFoundError("Analyse introuvable")
        doc = await self._get_document(document_id)
        if not self._can_access_doc(user, doc):
            raise ForbiddenError("Accès refusé")
        return self._to_out(analysis)

    async def enqueue_analysis(self, user: User, document_id: str) -> CVAnalysisOut:
        doc = await self._get_document(document_id)
        if not self._can_access_doc(user, doc):
            raise ForbiddenError("Accès refusé")
        if doc.type not in {DocumentType.CV, DocumentType.OTHER}:
            raise ForbiddenError("Seuls les CV/documents candidats peuvent être analysés")

        analysis = await CVAnalysis.find_one(CVAnalysis.document_id == doc.id)
        if analysis is None:
            analysis = CVAnalysis(
                document_id=doc.id,  # type: ignore[arg-type]
                candidate_id=doc.owner_id,
                status="PENDING",
                source_filename=doc.filename,
                source_mime_type=doc.mime_type,
            )
            await analysis.insert()
        else:
            analysis.status = "PENDING"
            analysis.error = None
            analysis.updated_at = utcnow()
            await analysis.save()
        return self._to_out(analysis)

    async def run_analysis(self, document_id: str) -> CVAnalysisOut:
        doc = await self._get_document(document_id)
        analysis = await CVAnalysis.find_one(CVAnalysis.document_id == doc.id)
        if analysis is None:
            analysis = CVAnalysis(
                document_id=doc.id,  # type: ignore[arg-type]
                candidate_id=doc.owner_id,
                source_filename=doc.filename,
                source_mime_type=doc.mime_type,
            )
            await analysis.insert()

        analysis.status = "PROCESSING"
        analysis.updated_at = utcnow()
        await analysis.save()
        try:
            data = await store.get(doc.file_key)
            text = extract_text(doc.filename, doc.mime_type, data)
            analysis.extracted_text = text
            analysis.extracted = parse_profile(text)
            analysis.status = "DONE"
            analysis.error = None
        except Exception as exc:  # noqa: BLE001
            analysis.status = "FAILED"
            analysis.error = str(exc)
        analysis.updated_at = utcnow()
        await analysis.save()
        return self._to_out(analysis)

    async def validate(self, user: User, document_id: str, payload: CVValidationRequest) -> CVAnalysisOut:
        analysis = await CVAnalysis.find_one(CVAnalysis.document_id == PydanticObjectId(document_id))
        if analysis is None:
            raise NotFoundError("Analyse introuvable")
        doc = await self._get_document(document_id)
        if not self._can_access_doc(user, doc):
            raise ForbiddenError("Accès refusé")
        analysis.validated = payload.validated.model_dump()
        analysis.validated_by = user.id  # type: ignore[assignment]
        analysis.validated_at = utcnow()
        analysis.status = "DONE"
        analysis.updated_at = utcnow()
        await analysis.save()
        return self._to_out(analysis)

    async def match_application(self, user: User, application_id: str) -> MatchResultOut:
        application = await self.applications.get(application_id)
        if application is None:
            raise NotFoundError("Candidature introuvable")
        if user.role == Role.CANDIDATE and application.candidate_id != user.id:
            raise ForbiddenError("Accès refusé")
        if user.role == Role.RH and application.recruiter_id != user.id:
            raise ForbiddenError("Accès refusé")

        job = await self.jobs.get_by_id(str(application.job_id))
        if job is None:
            raise NotFoundError("Offre introuvable")

        analysis = await CVAnalysis.find_one(CVAnalysis.document_id == application.cv_document_id)
        profile = (analysis.validated or analysis.extracted) if analysis else {}
        if not profile:
            # fallback minimal
            profile = {"skills": [], "experiences": [], "education": [], "degrees": [], "certifications": [], "languages": []}

        explanation = compute_match(
            profile,
            {
                "title": job.title,
                "description": job.description,
                "requirements": getattr(job, "requirements", ""),
                "required_skills": job.required_skills,
                "nice_to_have_skills": getattr(job, "nice_to_have_skills", []) or [],
            },
        )

        application.ai_score = explanation["score"]
        application.ai_status = "DONE"
        application.ai_explanation = explanation
        application.updated_at = utcnow()
        await application.save()

        return MatchResultOut(
            application_id=str(application.id),
            status="DONE",
            score=explanation["score"],
            explanation=MatchExplanation(**explanation),
        )

    async def get_match(self, user: User, application_id: str) -> MatchResultOut:
        application = await self.applications.get(application_id)
        if application is None:
            raise NotFoundError("Candidature introuvable")
        if user.role == Role.CANDIDATE and application.candidate_id != user.id:
            raise ForbiddenError("Accès refusé")
        if user.role == Role.RH and application.recruiter_id != user.id:
            raise ForbiddenError("Accès refusé")
        explanation = application.ai_explanation or None
        return MatchResultOut(
            application_id=str(application.id),
            status=application.ai_status,
            score=application.ai_score,
            explanation=MatchExplanation(**explanation) if explanation else None,
        )
