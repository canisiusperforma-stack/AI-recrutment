"""Test smoke assistant IA (RAG + MCP) avec contr?le d'acc?s."""

import uuid

import httpx
import pytest

from app.core.constants import Role, UserStatus
from app.core.security import hash_password
from app.models.user import User

PASSWORD = "Assist123!"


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
async def test_assistant_chat_and_sensitive_action_confirmation(client: httpx.AsyncClient) -> None:
    rh = await _user(Role.RH, "rh")
    token = await _token(client, rh.email)

    r = await client.post(
        "/api/v1/ai/assistant/chat",
        headers=_auth(token),
        json={"message": "Donne-moi les statistiques de recrutement"},
    )
    assert r.status_code == 200
    body = r.json()
    assert "reply" in body
    assert "statistiques" in body["reply"].lower() or "total" in body["reply"].lower()

    # action sensible => confirmation
    r2 = await client.post(
        "/api/v1/ai/assistant/chat",
        headers=_auth(token),
        json={"message": "Cr?e une offre D?veloppeur Python"},
    )
    assert r2.status_code == 200
    body2 = r2.json()
    assert body2["pending_action"] is not None or "confirmation" in body2["reply"].lower()
    if body2["pending_action"] is not None:
        assert body2["pending_action"]["action"] == "create_job"
