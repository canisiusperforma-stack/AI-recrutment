"""Tests s?curit? dashboards/permissions."""

import uuid

import httpx
import pytest

from app.core.constants import Role, UserStatus
from app.core.security import hash_password
from app.models.user import User

PASSWORD = "DashPass123!"


async def _user(role: Role, prefix: str) -> User:
    user = User(
        email=f"{prefix}-{uuid.uuid4().hex[:8]}@example.com",
        password_hash=hash_password(PASSWORD),
        role=role,
        status=UserStatus.ACTIVE,
        is_email_verified=True,
    )
    await user.insert()
    return user


async def _token(client: httpx.AsyncClient, email: str) -> str:
    r = await client.post("/api/v1/auth/login", json={"email": email, "password": PASSWORD})
    assert r.status_code == 200
    return r.json()["access_token"]


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_dashboard_role_guards(client: httpx.AsyncClient) -> None:
    cand = await _user(Role.CANDIDATE, "cand")
    rh = await _user(Role.RH, "rh")
    admin = await _user(Role.ADMIN, "admin")
    cand_t = await _token(client, cand.email)
    rh_t = await _token(client, rh.email)
    admin_t = await _token(client, admin.email)

    ok = await client.get("/api/v1/dashboard/candidate", headers=_auth(cand_t))
    assert ok.status_code == 200
    assert ok.json()["stats"]["total"] == 0

    forbidden = await client.get("/api/v1/dashboard/admin", headers=_auth(rh_t))
    assert forbidden.status_code == 403

    ok_rh = await client.get("/api/v1/dashboard/recruiter", headers=_auth(rh_t))
    assert ok_rh.status_code == 200

    ok_admin = await client.get("/api/v1/dashboard/admin", headers=_auth(admin_t))
    assert ok_admin.status_code == 200
    assert "ai_services" in ok_admin.json()
