"""Cas d'utilisation des candidatures : dépôt, suivi, workflow, commentaires."""

from beanie import PydanticObjectId

from ..core.constants import ApplicationStatus, DocumentType, JobStatus, Role
from ..core.exceptions import ConflictError, ForbiddenError, NotFoundError
from ..models import utcnow
from ..models.application import Application, InternalComment, TimelineEvent
from ..models.user import User
from ..repositories.application_repo import ApplicationRepository
from ..repositories.candidate_repo import CandidateRepository
from ..repositories.document_repo import DocumentRepository
from ..repositories.job_repo import JobRepository
from ..repositories.user_repo import UserRepository
from ..schemas.application import (
    ApplicationCreate,
    ApplicationList,
    ApplicationOut,
    CommentOut,
    TimelineOut,
)
from .notification_service import NotificationService

ALLOWED_TRANSITIONS: dict[ApplicationStatus, set[ApplicationStatus]] = {
    ApplicationStatus.SUBMITTED: {ApplicationStatus.UNDER_REVIEW, ApplicationStatus.REJECTED},
    ApplicationStatus.UNDER_REVIEW: {
        ApplicationStatus.SHORTLISTED,
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.REJECTED,
    },
    ApplicationStatus.SHORTLISTED: {
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.ACCEPTED,
        ApplicationStatus.REJECTED,
    },
    ApplicationStatus.INTERVIEW: {ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED},
    ApplicationStatus.ACCEPTED: set(),
    ApplicationStatus.REJECTED: set(),
}


class ApplicationService:
    def __init__(
        self,
        applications: ApplicationRepository | None = None,
        documents: DocumentRepository | None = None,
        jobs: JobRepository | None = None,
        users: UserRepository | None = None,
        notifications: NotificationService | None = None,
    ) -> None:
        self.applications = applications or ApplicationRepository()
        self.documents = documents or DocumentRepository()
        self.jobs = jobs or JobRepository()
        self.users = users or UserRepository()
        self.notifications = notifications or NotificationService()

    # ---------- helpers ----------
    async def _to_out(self, application: Application) -> ApplicationOut:
        job = await self.jobs.get_by_id(str(application.job_id))
        candidate = await self.users.get_by_id(application.candidate_id)
        profile = await CandidateRepository().get_by_user_id(application.candidate_id)
        name = (
            f"{profile.first_name} {profile.last_name}".strip()
            if profile
            else (candidate.email.split("@")[0] if candidate else "Candidat")
        )
        return ApplicationOut(
            id=str(application.id),
            job_id=str(application.job_id),
            job_title=job.title if job else "",
            company_name=job.company_name if job else "",
            candidate_id=str(application.candidate_id),
            candidate_name=name,
            candidate_email=candidate.email if candidate else "",
            recruiter_id=str(application.recruiter_id) if application.recruiter_id else None,
            status=application.status,
            cv_document_id=str(application.cv_document_id),
            cover_letter_document_id=(
                str(application.cover_letter_document_id)
                if application.cover_letter_document_id
                else None
            ),
            cover_letter_text=application.cover_letter_text,
            additional_document_ids=[str(oid) for oid in application.additional_document_ids],
            ai_score=application.ai_score,
            ai_status=getattr(application, "ai_status", "PENDING"),
            ai_explanation=getattr(application, "ai_explanation", {}) or {},
            timeline=[TimelineOut.model_validate(event) for event in application.timeline],
            comments=[CommentOut.model_validate(comment) for comment in application.comments],
            created_at=application.created_at,
            updated_at=application.updated_at,
        )

    def _can_manage(self, user: User, application: Application) -> bool:
        return user.role == Role.ADMIN or (
            user.role == Role.RH and application.recruiter_id == user.id
        )

    async def _owned_document(self, user: User, document_id: str, allowed_types: set[DocumentType]):
        document = await self.documents.get(document_id)
        if document is None or document.owner_id != user.id or document.type not in allowed_types:
            raise NotFoundError("Document introuvable ou non autorisé")
        return document

    # ---------- candidat ----------
    async def apply(self, candidate: User, payload: ApplicationCreate) -> ApplicationOut:
        job = await self.jobs.get_by_id(payload.job_id)
        if job is None or job.status != JobStatus.PUBLISHED:
            raise NotFoundError("Offre indisponible")

        cv = await self._owned_document(candidate, payload.cv_document_id, {DocumentType.CV})
        cover_letter = None
        if payload.cover_letter_document_id:
            cover_letter = await self._owned_document(
                candidate,
                payload.cover_letter_document_id,
                {DocumentType.COVER_LETTER, DocumentType.OTHER},
            )
        additional: list[PydanticObjectId] = []
        for document_id in payload.additional_document_ids:
            document = await self._owned_document(
                candidate, document_id, {DocumentType.CV, DocumentType.COVER_LETTER, DocumentType.OTHER}
            )
            additional.append(document.id)  # type: ignore[arg-type]

        if await self.applications.get_pair(job.id, candidate.id):  # type: ignore[arg-type]
            raise ConflictError("Vous avez déjà postulé à cette offre")

        now = utcnow()
        application = Application(
            job_id=job.id,  # type: ignore[arg-type]
            candidate_id=candidate.id,  # type: ignore[arg-type]
            recruiter_id=job.recruiter_id,
            status=ApplicationStatus.SUBMITTED,
            cv_document_id=cv.id,  # type: ignore[arg-type]
            cover_letter_document_id=cover_letter.id if cover_letter else None,
            cover_letter_text=payload.cover_letter_text,
            additional_document_ids=additional,
            timeline=[
                TimelineEvent(
                    at=now,
                    status=ApplicationStatus.SUBMITTED,
                    actor_id=str(candidate.id),
                    note="Candidature envoyée",
                )
            ],
        )
        await application.insert()

        profile = await CandidateRepository().get_by_user_id(candidate.id)
        candidate_name = (
            f"{profile.first_name} {profile.last_name}".strip() if profile else candidate.email
        )
        await self.notifications.application_submitted(
            job.recruiter_id, candidate_name, job.title, application.id  # type: ignore[arg-type]
        )

        # Best-effort: analyse CV + matching explicable (ne bloque pas la candidature).
        try:
            from .ai_service import AIService

            ai = AIService()
            await ai.run_analysis(str(cv.id))
            await ai.match_application(candidate, str(application.id))
        except Exception:
            import logging
            logging.getLogger(__name__).warning("AI best-effort analysis failed", exc_info=True)

        # Recharger (le matching peut avoir mis ? jour score/explication)
        refreshed = await self.applications.get(str(application.id))
        return await self._to_out(refreshed or application)

    async def list_for_candidate(
        self,
        candidate: User,
        status: ApplicationStatus | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> ApplicationList:
        items, total = await self.applications.list(
            candidate_id=str(candidate.id), status=status, page=page, page_size=page_size
        )
        return ApplicationList(
            items=[await self._to_out(item) for item in items],
            total=total,
            page=page,
            page_size=page_size,
            pages=(total + page_size - 1) // page_size,
        )

    # ---------- RH / admin ----------
    async def list_for_recruiter(
        self,
        user: User,
        *,
        job_id: str | None = None,
        status: ApplicationStatus | None = None,
        query: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> ApplicationList:
        recruiter_id = None if user.role == Role.ADMIN else str(user.id)
        items, total = await self.applications.list(
            recruiter_id=recruiter_id,
            job_id=job_id,
            status=status,
            page=page,
            page_size=page_size,
        )
        outputs = [await self._to_out(item) for item in items]
        if query:
            needle = query.lower()
            outputs = [
                item
                for item in outputs
                if needle in f"{item.candidate_name} {item.job_title} {item.candidate_email}".lower()
            ]
            total = len(outputs)
        return ApplicationList(
            items=outputs,
            total=total,
            page=page,
            page_size=page_size,
            pages=(total + page_size - 1) // page_size,
        )

    async def get_for_user(self, application_id: str, user: User) -> ApplicationOut:
        application = await self.applications.get(application_id)
        if application is None:
            raise NotFoundError("Candidature introuvable")
        if application.candidate_id != user.id and not self._can_manage(user, application):
            raise ForbiddenError("Accès refusé à cette candidature")
        return await self._to_out(application)

    async def change_status(
        self, user: User, application_id: str, target: ApplicationStatus, note: str | None = None
    ) -> ApplicationOut:
        application = await self.applications.get(application_id)
        if application is None:
            raise NotFoundError("Candidature introuvable")
        if not self._can_manage(user, application):
            raise ForbiddenError("Seul le recruteur concerné ou un admin peut changer le statut")
        if target not in ALLOWED_TRANSITIONS.get(application.status, set()):
            raise ConflictError(
                f"Transition {application.status.value} → {target.value} non autorisée"
            )

        application.status = target
        application.timeline.append(
            TimelineEvent(
                at=utcnow(), status=target, actor_id=str(user.id), note=note or target.value
            )
        )
        application.updated_at = utcnow()
        await application.save()

        job = await self.jobs.get_by_id(str(application.job_id))
        await self.notifications.status_changed(
            application.candidate_id, target.value, job.title if job else "", application.id  # type: ignore[arg-type]
        )
        return await self._to_out(application)

    async def add_comment(self, user: User, application_id: str, text: str) -> ApplicationOut:
        application = await self.applications.get(application_id)
        if application is None:
            raise NotFoundError("Candidature introuvable")
        if not self._can_manage(user, application):
            raise ForbiddenError("Commentaire réservé aux recruteurs")
        application.comments.append(
            InternalComment(author_id=str(user.id), text=text, at=utcnow())
        )
        application.updated_at = utcnow()
        await application.save()
        return await self._to_out(application)

    # ---------- statistiques ----------
    async def candidate_stats(self, candidate: User) -> dict:
        items, _ = await self.applications.list(
            candidate_id=str(candidate.id), page=1, page_size=500
        )
        by_status = {status.value: 0 for status in ApplicationStatus}
        for item in items:
            by_status[item.status.value] += 1
        scores = [item.ai_score for item in items if item.ai_score is not None]
        return {
            "total": len(items),
            "by_status": by_status,
            "average_score": round(sum(scores) / len(scores), 1) if scores else None,
        }

    async def recruiter_stats(self, user: User) -> dict:
        items, _ = await self.applications.list(
            recruiter_id=None if user.role == Role.ADMIN else str(user.id),
            page=1,
            page_size=1000,
        )
        by_status = {status.value: 0 for status in ApplicationStatus}
        for item in items:
            by_status[item.status.value] += 1
        return {"total": len(items), "by_status": by_status}
