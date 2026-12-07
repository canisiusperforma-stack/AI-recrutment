"""Endpoints /api/v1/dashboard — statistiques réelles par rôle."""

from fastapi import APIRouter

from ...api.deps import AdminUser, CurrentUser
from ...core.constants import Role
from ...core.exceptions import ForbiddenError
from ...services.dashboard_service import DashboardService

router = APIRouter(prefix="/dashboard", tags=["dashboard"])
_service = DashboardService()


@router.get("/candidate", summary="Dashboard candidat")
async def candidate_dashboard(user: CurrentUser):
    if user.role != Role.CANDIDATE:
        raise ForbiddenError("Réservé aux candidats")
    return await _service.candidate(user.id)


@router.get("/recruiter", summary="Dashboard RH")
async def recruiter_dashboard(user: CurrentUser):
    if user.role not in {Role.RH, Role.ADMIN}:
        raise ForbiddenError("Réservé aux recruteurs")
    return await _service.recruiter(user.id)


@router.get("/admin", summary="Dashboard administrateur")
async def admin_dashboard(user: AdminUser):
    return await _service.admin()
