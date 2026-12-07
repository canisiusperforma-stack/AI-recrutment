"""Cas d'utilisation des entretiens."""

from ..core.constants import Role
from ..core.exceptions import ForbiddenError, NotFoundError
from ..models.interview import Interview
from ..repositories.application_repo import ApplicationRepository
from ..repositories.interview_repo import InterviewRepository
from ..schemas.application import InterviewCreate, InterviewOut
from .notification_service import NotificationService


class InterviewService:
    def __init__(self, interviews: InterviewRepository | None = None) -> None:
        self.interviews = interviews or InterviewRepository()
        self.applications = ApplicationRepository()
        self.notifications = NotificationService()

    @staticmethod
    def _to_out(interview: Interview) -> InterviewOut:
        return InterviewOut(
            id=str(interview.id),
            application_id=str(interview.application_id),
            job_id=str(interview.job_id),
            candidate_id=str(interview.candidate_id),
            recruiter_id=str(interview.recruiter_id),
            type=interview.type,
            scheduled_at=interview.scheduled_at,
            duration_min=interview.duration_min,
            location=interview.location,
            status=interview.status,
            notes=interview.notes,
        )

    async def schedule(self, user, payload: InterviewCreate) -> InterviewOut:
        application = await self.applications.get(payload.application_id)
        if application is None:
            raise NotFoundError("Candidature introuvable")
        if user.role != Role.ADMIN and application.recruiter_id != user.id:
            raise ForbiddenError("Seul le recruteur concerné peut planifier cet entretien")

        interview = Interview(
            application_id=application.id,  # type: ignore[arg-type]
            job_id=application.job_id,
            candidate_id=application.candidate_id,
            recruiter_id=user.id,  # type: ignore[arg-type]
            type=payload.type,
            scheduled_at=payload.scheduled_at,
            duration_min=payload.duration_min,
            location=payload.location,
        )
        await interview.insert()
        await self.notifications.emit(
            application.candidate_id,
            "INTERVIEW_SCHEDULED",
            "Entretien planifi?",
            f"Un entretien {interview.type} est planifi? le {interview.scheduled_at.strftime('%d/%m/%Y %H:%M')}.",
            {"interview_id": str(interview.id), "application_id": str(application.id)},
        )
        return self._to_out(interview)

    async def list(self, user) -> list[InterviewOut]:
        items = await self.interviews.list(
            None if user.role == Role.ADMIN else user.id  # type: ignore[arg-type]
        )
        return [self._to_out(item) for item in items]

    async def set_status(self, user, interview_id: str, status: str) -> InterviewOut:
        interview = await self.interviews.get(interview_id)
        if interview is None:
            raise NotFoundError("Entretien introuvable")
        if user.role != Role.ADMIN and interview.recruiter_id != user.id:
            raise ForbiddenError("Accès refusé")
        if status not in {"SCHEDULED", "COMPLETED", "CANCELLED"}:
            raise NotFoundError("Statut d'entretien invalide")
        interview.status = status
        await interview.save()
        return self._to_out(interview)
