"""Agrégations pour les tableaux de bord (données réelles, périmètre par rôle)."""

from __future__ import annotations

from datetime import datetime, timedelta

from beanie import PydanticObjectId

from ..core.constants import ApplicationStatus, JobStatus, Role
from ..models import utcnow
from ..models.application import Application
from ..models.call import Call
from ..models.conversation import Conversation
from ..models.interview import Interview
from ..models.job import Job
from ..models.notification import Notification
from ..models.user import User


class DashboardService:
    async def candidate(self, user_id: PydanticObjectId) -> dict:
        oid = user_id
        apps = await Application.find(Application.candidate_id == oid).to_list()
        by_status = {s.value: 0 for s in ApplicationStatus}
        for a in apps:
            by_status[a.status.value] = by_status.get(a.status.value, 0) + 1

        interviews = await Interview.find(Interview.candidate_id == oid).to_list()
        upcoming = [i for i in interviews if i.status == "SCHEDULED" and i.scheduled_at >= utcnow() - timedelta(hours=1)]

        notifs = await Notification.find(Notification.user_id == oid).sort("-created_at").limit(5).to_list()
        convs = await Conversation.find(Conversation.participants == oid).sort("-updated_at").limit(5).to_list()

        # evolution last 6 months (simple)
        now = utcnow()
        evolution = []
        for i in range(5, -1, -1):
            month = (now.month - i - 1) % 12 + 1
            year = now.year - ((5 - i + (12 - now.month)) // 12)
            label = datetime(year, month, 1).strftime("%b")
            count = sum(1 for a in apps if a.created_at.month == month and a.created_at.year == year)
            evolution.append({"month": label, "candidatures": count})

        return {
            "stats": {
                "total": len(apps),
                "in_progress": by_status[ApplicationStatus.SUBMITTED.value] + by_status[ApplicationStatus.UNDER_REVIEW.value] + by_status[ApplicationStatus.SHORTLISTED.value] + by_status[ApplicationStatus.INTERVIEW.value],
                "shortlisted": by_status[ApplicationStatus.SHORTLISTED.value],
                "interviews": len(upcoming),
                "accepted": by_status[ApplicationStatus.ACCEPTED.value],
                "rejected": by_status[ApplicationStatus.REJECTED.value],
            },
            "by_status": by_status,
            "evolution": evolution,
            "recent_notifications": [
                {"id": str(n.id), "type": n.type, "title": n.title, "body": n.body, "created_at": n.created_at.isoformat(), "read_at": n.read_at.isoformat() if n.read_at else None}
                for n in notifs
            ],
            "recent_conversations": [
                {"id": str(c.id), "last_message_text": c.last_message_text, "updated_at": c.updated_at.isoformat() if c.updated_at else None}
                for c in convs
            ],
        }

    async def recruiter(self, user_id: PydanticObjectId) -> dict:
        jobs = await Job.find(Job.recruiter_id == user_id).to_list()
        job_ids = [j.id for j in jobs]
        apps = await Application.find({"job_id": {"$in": job_ids}}).to_list() if job_ids else []
        by_status = {s.value: 0 for s in ApplicationStatus}
        for a in apps:
            by_status[a.status.value] = by_status.get(a.status.value, 0) + 1

        interviews = await Interview.find(Interview.recruiter_id == user_id).to_list()
        upcoming = [i for i in interviews if i.status == "SCHEDULED"]

        by_job = []
        for j in jobs[:10]:
            japps = [a for a in apps if a.job_id == j.id]
            by_job.append({"job_id": str(j.id), "title": j.title, "status": j.status.value, "applications": len(japps)})

        now = utcnow()
        evolution = []
        for i in range(5, -1, -1):
            month = (now.month - i - 1) % 12 + 1
            year = now.year - ((5 - i + (12 - now.month)) // 12)
            label = datetime(year, month, 1).strftime("%b")
            count = sum(1 for a in apps if a.created_at.month == month and a.created_at.year == year)
            evolution.append({"month": label, "candidatures": count})

        recent = sorted(apps, key=lambda a: a.updated_at, reverse=True)[:8]
        return {
            "stats": {
                "published_jobs": sum(1 for j in jobs if j.status == JobStatus.PUBLISHED),
                "total_jobs": len(jobs),
                "applications_received": len(apps),
                "pending": by_status[ApplicationStatus.SUBMITTED.value] + by_status[ApplicationStatus.UNDER_REVIEW.value],
                "shortlisted": by_status[ApplicationStatus.SHORTLISTED.value],
                "interviews": len(upcoming),
            },
            "by_status": by_status,
            "by_job": by_job,
            "evolution": evolution,
            "recent_activity": [
                {"id": str(a.id), "status": a.status.value, "job_id": str(a.job_id), "candidate_id": str(a.candidate_id), "updated_at": a.updated_at.isoformat()}
                for a in recent
            ],
        }

    async def admin(self) -> dict:
        users = await User.find_all().to_list()
        jobs = await Job.find_all().to_list()
        apps = await Application.find_all().to_list()
        calls = await Call.find_all().to_list()
        by_status = {s.value: 0 for s in ApplicationStatus}
        for a in apps:
            by_status[a.status.value] = by_status.get(a.status.value, 0) + 1

        recent_users = sorted(users, key=lambda u: u.created_at, reverse=True)[:8]
        recent_apps = sorted(apps, key=lambda a: a.created_at, reverse=True)[:8]

        # AI service state (basic)
        from ..modules.rag.store import rag_store
        ai_state = {
            "rag_backend": rag_store.backend_name,
            "matching": "available",
            "extraction": "available",
        }

        return {
            "stats": {
                "users": len(users),
                "candidates": sum(1 for u in users if u.role == Role.CANDIDATE),
                "recruiters": sum(1 for u in users if u.role == Role.RH),
                "admins": sum(1 for u in users if u.role == Role.ADMIN),
                "jobs": len(jobs),
                "published_jobs": sum(1 for j in jobs if j.status == JobStatus.PUBLISHED),
                "applications": len(apps),
                "calls": len(calls),
            },
            "by_status": by_status,
            "recent_users": [
                {"id": str(u.id), "email": u.email, "role": u.role.value, "created_at": u.created_at.isoformat()}
                for u in recent_users
            ],
            "recent_applications": [
                {"id": str(a.id), "status": a.status.value, "created_at": a.created_at.isoformat(), "job_id": str(a.job_id)}
                for a in recent_apps
            ],
            "ai_services": ai_state,
        }
