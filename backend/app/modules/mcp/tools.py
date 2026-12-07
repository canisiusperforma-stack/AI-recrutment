"""Outils MCP (logique métier) avec contrôle des permissions et confirmation."""

from __future__ import annotations

import logging
from typing import Any

from ...core.constants import Role
from ...core.exceptions import ForbiddenError
from ...models.user import User
from ...repositories.application_repo import ApplicationRepository
from ...repositories.candidate_repo import CandidateRepository
from ...repositories.conversation_repo import ConversationRepository
from ...repositories.job_repo import JobRepository
from ...repositories.user_repo import UserRepository
from ...schemas.application import InterviewCreate
from ...schemas.job import JobCreate
from ...services.application_service import ApplicationService
from ...services.interview_service import InterviewService
from ...services.job_service import JobService
from ...services.messaging_service import MessagingService

logger = logging.getLogger("mcp.tools")


def _sensitive(action: str, confirmed: bool, summary: str) -> dict[str, Any] | None:
    if not confirmed:
        return {
            "status": "confirmation_required",
            "action": action,
            "summary": summary,
            "message": "Action sensible : confirmation explicite requise avant exécution.",
        }
    logger.info("MCP action confirmed action=%s", action)
    return None


class MCPTools:
    def __init__(self) -> None:
        self.jobs = JobRepository()
        self.job_service = JobService()
        self.applications = ApplicationRepository()
        self.application_service = ApplicationService()
        self.candidates = CandidateRepository()
        self.users = UserRepository()
        self.conversations = ConversationRepository()
        self.messaging = MessagingService()
        self.interviews = InterviewService()

    # Candidate MCP
    async def search_candidates(self, user: User, query: str = "", limit: int = 10) -> dict[str, Any]:
        if user.role not in {Role.RH, Role.ADMIN}:
            raise ForbiddenError("Permission refusée")
        apps, _ = await self.applications.list(recruiter_id=None if user.role == Role.ADMIN else str(user.id), page_size=100)
        seen = set()
        items = []
        needle = query.lower()
        for app in apps:
            cid = str(app.candidate_id)
            if cid in seen:
                continue
            seen.add(cid)
            profile = await self.candidates.get_by_user_id(app.candidate_id)
            u = await self.users.get_by_id(app.candidate_id)
            name = f"{profile.first_name} {profile.last_name}".strip() if profile else (u.email if u else cid)
            hay = f"{name} {u.email if u else ''} {' '.join(profile.skills) if profile else ''}".lower()
            if needle and needle not in hay:
                continue
            items.append({"id": cid, "name": name, "email": u.email if u else None, "skills": profile.skills if profile else []})
            if len(items) >= limit:
                break
        logger.info("MCP search_candidates user=%s q=%s n=%s", user.id, query, len(items))
        return {"items": items}

    async def get_candidate_details(self, user: User, candidate_id: str) -> dict[str, Any]:
        if user.role == Role.CANDIDATE and str(user.id) != candidate_id:
            raise ForbiddenError("Accès refusé")
        profile = await self.candidates.get_by_user_id(candidate_id)  # type: ignore[arg-type]
        u = await self.users.get_by_id(candidate_id)  # type: ignore[arg-type]
        if not u:
            return {"error": "Candidat introuvable"}
        return {
            "id": candidate_id,
            "email": u.email,
            "name": f"{profile.first_name} {profile.last_name}".strip() if profile else u.email,
            "skills": profile.skills if profile else [],
            "location": profile.location if profile else None,
        }

    async def get_candidate_applications(self, user: User, candidate_id: str | None = None) -> dict[str, Any]:
        cid = candidate_id or str(user.id)
        if user.role == Role.CANDIDATE and str(user.id) != cid:
            raise ForbiddenError("Accès refusé")
        items, total = await self.applications.list(candidate_id=cid, page_size=50)
        return {"total": total, "items": [{"id": str(a.id), "job_id": str(a.job_id), "status": a.status.value, "ai_score": a.ai_score} for a in items]}

    # Job MCP
    async def search_jobs(self, user: User, query: str = "", limit: int = 10) -> dict[str, Any]:
        jobs, total = await self.jobs.list_public(page=1, page_size=limit, query=query or None)
        return {"total": total, "items": [{"id": str(j.id), "title": j.title, "company": j.company_name, "location": j.location, "skills": j.required_skills} for j in jobs]}

    async def get_job_details(self, user: User, job_id: str) -> dict[str, Any]:
        job = await self.jobs.get_by_id(job_id)
        if not job:
            return {"error": "Offre introuvable"}
        return {"id": str(job.id), "title": job.title, "company": job.company_name, "description": job.description, "required_skills": job.required_skills, "location": job.location, "status": job.status.value}

    async def create_job(self, user: User, payload: dict[str, Any], confirmed: bool = False) -> dict[str, Any]:
        if user.role not in {Role.RH, Role.ADMIN}:
            raise ForbiddenError("Permission refusée")
        confirmation = _sensitive("create_job", confirmed, f"Créer l'offre '{payload.get('title')}'")
        if confirmation:
            return confirmation
        job = await self.job_service.create(user, JobCreate(**payload))
        return {"status": "ok", "job_id": job.id, "title": job.title}

    # Recruitment MCP
    async def get_applications(self, user: User, job_id: str | None = None, status: str | None = None) -> dict[str, Any]:
        if user.role not in {Role.RH, Role.ADMIN}:
            raise ForbiddenError("Permission refusée")
        items, total = await self.applications.list(recruiter_id=None if user.role == Role.ADMIN else str(user.id), job_id=job_id, status=status, page_size=50)  # type: ignore[arg-type]
        return {"total": total, "items": [{"id": str(a.id), "job_id": str(a.job_id), "candidate_id": str(a.candidate_id), "status": a.status.value, "ai_score": a.ai_score} for a in items]}

    async def update_application_status(self, user: User, application_id: str, status: str, note: str | None = None, confirmed: bool = False) -> dict[str, Any]:
        if user.role not in {Role.RH, Role.ADMIN}:
            raise ForbiddenError("Permission refusée")
        confirmation = _sensitive("update_application_status", confirmed, f"Passer la candidature {application_id} en {status}")
        if confirmation:
            return confirmation
        out = await self.application_service.change_status(user, application_id, status, note)  # type: ignore[arg-type]
        return {"status": "ok", "application_id": out.id, "new_status": out.status.value}

    async def schedule_interview(self, user: User, payload: dict[str, Any], confirmed: bool = False) -> dict[str, Any]:
        if user.role not in {Role.RH, Role.ADMIN}:
            raise ForbiddenError("Permission refusée")
        confirmation = _sensitive("schedule_interview", confirmed, f"Planifier un entretien pour la candidature {payload.get('application_id')}")
        if confirmation:
            return confirmation
        out = await self.interviews.schedule(user, InterviewCreate(**payload))
        return {"status": "ok", "interview_id": out.id, "scheduled_at": str(out.scheduled_at)}

    async def get_recruitment_stats(self, user: User) -> dict[str, Any]:
        if user.role not in {Role.RH, Role.ADMIN}:
            raise ForbiddenError("Permission refusée")
        return await self.application_service.recruiter_stats(user)

    async def generate_recruitment_report(self, user: User) -> dict[str, Any]:
        if user.role not in {Role.RH, Role.ADMIN}:
            raise ForbiddenError("Permission refusée")
        stats = await self.application_service.recruiter_stats(user)
        return {
            "summary": f"Total candidatures: {stats.get('total', 0)}. Répartition: {stats.get('by_status', {})}.",
            "stats": stats,
            "note": "Rapport généré à partir des données accessibles par l'utilisateur.",
        }

    # Messaging MCP
    async def get_conversations(self, user: User) -> dict[str, Any]:
        conv = await self.messaging.list_conversations(user)
        return {"total": conv.total, "items": [{"id": c.id, "last_message": c.last_message_text} for c in conv.items]}

    async def get_conversation_history(self, user: User, conversation_id: str) -> dict[str, Any]:
        msgs = await self.messaging.list_messages(user, conversation_id, page=1, page_size=30)
        return {"total": msgs.total, "items": [{"id": m.id, "sender_name": m.sender_name, "body": m.body, "created_at": str(m.created_at)} for m in msgs.items]}

    async def send_message(self, user: User, conversation_id: str, body: str, confirmed: bool = False) -> dict[str, Any]:
        confirmation = _sensitive("send_message", confirmed, f"Envoyer un message dans la conversation {conversation_id}")
        if confirmation:
            return confirmation
        msg = await self.messaging.send_message(user, conversation_id, body)
        return {"status": "ok", "message_id": msg.id}
