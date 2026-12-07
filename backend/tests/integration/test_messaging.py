"""Tests d'intégration : messagerie REST."""

import uuid

import httpx
import pytest

from app.core.constants import Role, UserStatus
from app.core.security import hash_password
from app.models.user import User

PASSWORD = "MsgPass123!"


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
    response = await client.post("/api/v1/auth/login", json={"email": email, "password": PASSWORD})
    assert response.status_code == 200
    return response.json()["access_token"]


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_conversation_message_flow(client: httpx.AsyncClient) -> None:
    rh = await _user(Role.RH, "rh")
    candidate = await _user(Role.CANDIDATE, "cand")
    rh_token = await _token(client, rh.email)
    cand_token = await _token(client, candidate.email)

    created = await client.post(
        "/api/v1/conversations/",
        headers=_auth(cand_token),
        json={"participant_id": str(rh.id)},
    )
    assert created.status_code == 201, created.text
    conversation = created.json()
    assert len(conversation["participants"]) == 2

    sent = await client.post(
        f"/api/v1/messages/{conversation['id']}",
        headers=_auth(cand_token),
        json={"body": "Bonjour, je suis intéressé par votre offre."},
    )
    assert sent.status_code == 201, sent.text
    message = sent.json()
    assert message["body"].startswith("Bonjour")

    listed = await client.get(
        f"/api/v1/conversations/{conversation['id']}/messages",
        headers=_auth(rh_token),
    )
    assert listed.status_code == 200
    assert listed.json()["total"] == 1

    # RH replies
    reply = await client.post(
        f"/api/v1/messages/{conversation['id']}",
        headers=_auth(rh_token),
        json={"body": "Merci pour votre message.", "reply_to_id": message["id"]},
    )
    assert reply.status_code == 201
    assert reply.json()["reply_to_id"] == message["id"]

    # read receipts
    read = await client.post(f"/api/v1/conversations/{conversation['id']}/read", headers=_auth(rh_token))
    assert read.status_code == 200

    # candidate cannot open conversation with another candidate
    other = await _user(Role.CANDIDATE, "cand2")
    forbidden = await client.post(
        "/api/v1/conversations/",
        headers=_auth(cand_token),
        json={"participant_id": str(other.id)},
    )
    assert forbidden.status_code == 403

    # search
    found = await client.get("/api/v1/conversations/users/search", headers=_auth(cand_token), params={"q": "rh-"})
    assert found.status_code == 200
    assert any(item["id"] == str(rh.id) for item in found.json())
