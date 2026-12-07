"""Tests d'intégration : authentification, rotation des tokens, RBAC."""

import uuid

import httpx
import pytest

from app.core.constants import Role, UserStatus
from app.core.security import hash_password
from app.models.user import User
from app.services.user_service import UserService

PASSWORD = "TestPass123!"


def _email(prefix: str = "user") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}@example.com"


async def _register(client: httpx.AsyncClient, **overrides) -> dict:
    payload = {
        "email": _email(),
        "password": PASSWORD,
        "first_name": "Jean",
        "last_name": "Dupont",
        **overrides,
    }
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


async def _login(client: httpx.AsyncClient, email: str, password: str = PASSWORD) -> httpx.Response:
    return await client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )


@pytest.mark.asyncio
async def test_register_login_and_me(client: httpx.AsyncClient) -> None:
    registered = await _register(client)
    assert registered["user"]["role"] == "CANDIDATE"
    assert "jobs:write" not in registered["user"]["permissions"]
    assert "profile:write" in registered["user"]["permissions"]

    response = await _login(client, registered["user"]["email"])
    assert response.status_code == 200
    body = response.json()
    assert body["access_token"] and body["refresh_token"]

    me = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {body['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == registered["user"]["email"]


@pytest.mark.asyncio
async def test_wrong_password_and_rate_limit(client: httpx.AsyncClient) -> None:
    email = _email("wrong")
    await _register(client, email=email)
    statuses = [(await _login(client, email, "BadPassword1!")).status_code for _ in range(5)]
    assert statuses == [401] * 5
    limited = await _login(client, email, "BadPassword1!")
    assert limited.status_code == 429
    assert limited.json()["error"]["code"] == "rate_limited"


@pytest.mark.asyncio
async def test_email_verification_flow(client: httpx.AsyncClient, monkeypatch) -> None:
    captured: list[str] = []
    monkeypatch.setattr(
        "app.services.auth_service.send_verification_code",
        lambda email, code: captured.append(code),
    )
    registered = await _register(client)
    assert registered["user"]["is_email_verified"] is False

    assert captured, "aucun code de vérification généré"
    assert len(captured[0]) == 6 and captured[0].isdigit()
    wrong = await client.post(
        "/api/v1/auth/verify-email",
        json={"email": registered["user"]["email"], "code": "000000" if captured[0] != "000000" else "111111"},
    )
    assert wrong.status_code == 401
    response = await client.post(
        "/api/v1/auth/verify-email",
        json={"email": registered["user"]["email"], "code": captured[0]},
    )
    assert response.status_code == 200

    client.cookies.set("access_token", registered["access_token"])
    me = await client.get("/api/v1/auth/me")
    assert me.json()["is_email_verified"] is True


@pytest.mark.asyncio
async def test_refresh_rotation_and_reuse_revokes_family(client: httpx.AsyncClient) -> None:
    registered = await _register(client)
    tokens = (await _login(client, registered["user"]["email"])).json()

    rotated = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert rotated.status_code == 200
    new_tokens = rotated.json()
    assert new_tokens["refresh_token"] != tokens["refresh_token"]

    reuse = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert reuse.status_code == 401

    revoked = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": new_tokens["refresh_token"]}
    )
    assert revoked.status_code == 401  # famille entière révoquée


@pytest.mark.asyncio
async def test_logout_revokes_refresh_token(client: httpx.AsyncClient) -> None:
    registered = await _register(client)
    tokens = (await _login(client, registered["user"]["email"])).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    response = await client.post(
        "/api/v1/auth/logout",
        headers=headers,
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert response.status_code == 200
    retry = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert retry.status_code == 401


@pytest.mark.asyncio
async def test_password_reset_revokes_all_sessions(client: httpx.AsyncClient, monkeypatch) -> None:
    captured: list[str] = []
    monkeypatch.setattr(
        "app.services.auth_service.send_password_reset_code",
        lambda email, code: captured.append(code),
    )
    registered = await _register(client)
    session = (await _login(client, registered["user"]["email"])).json()

    request = await client.post(
        "/api/v1/auth/forgot-password", json={"email": registered["user"]["email"]}
    )
    assert request.status_code == 200
    assert captured

    reset = await client.post(
        "/api/v1/auth/reset-password",
        json={"email": registered["user"]["email"], "code": captured[0], "new_password": "NewPass456!"},
    )
    assert reset.status_code == 200
    assert (await _login(client, registered["user"]["email"], PASSWORD)).status_code == 401
    assert (await _login(client, registered["user"]["email"], "NewPass456!")).status_code == 200

    old_session = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {session['access_token']}"},
    )
    assert old_session.status_code == 401


@pytest.mark.asyncio
async def test_change_password(client: httpx.AsyncClient) -> None:
    registered = await _register(client)
    token = registered["access_token"]
    response = await client.post(
        "/api/v1/auth/change-password",
        headers={"Authorization": f"Bearer {token}"},
        json={"current_password": PASSWORD, "new_password": "Changed789!"},
    )
    assert response.status_code == 200
    assert (await _login(client, registered["user"]["email"], "Changed789!")).status_code == 200


@pytest.mark.asyncio
async def test_rbac_candidate_cannot_access_admin(client: httpx.AsyncClient) -> None:
    registered = await _register(client)
    headers = {"Authorization": f"Bearer {registered['access_token']}"}
    response = await client.get("/api/v1/users/", headers=headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


@pytest.mark.asyncio
async def test_forged_role_claim_is_ignored(client: httpx.AsyncClient) -> None:
    """Un token signé avec un claim `role` ADMIN ne doit pas octroyer les droits admin."""
    from app.core.constants import TokenType
    from app.core.security import create_token
    from app.repositories.user_repo import UserRepository

    registered = await _register(client)
    user = await UserRepository().get_by_email(registered["user"]["email"])
    assert user is not None
    forged = create_token(
        str(user.id),
        TokenType.ACCESS,
        {"role": "ADMIN", "ver": user.token_version, "sid": "forged", "jti": "forged"},
    )

    response = await client.get(
        "/api/v1/users/", headers={"Authorization": f"Bearer {forged}"}
    )
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_admin_manages_hr_account(client: httpx.AsyncClient) -> None:
    admin = User(
        email=_email("admin"),
        password_hash=hash_password(PASSWORD),
        role=Role.ADMIN,
        status=UserStatus.ACTIVE,
        is_email_verified=True,
    )
    await admin.insert()
    login = await _login(client, admin.email)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    created = await client.post(
        "/api/v1/users/",
        headers=headers,
        json={
            "email": _email("rh"),
            "password": PASSWORD,
            "first_name": "Marie",
            "last_name": "Martin",
            "role": "RH",
        },
    )
    assert created.status_code == 201, created.text
    user_id = created.json()["id"]

    updated = await client.patch(
        f"/api/v1/users/{user_id}",
        headers=headers,
        json={"status": "SUSPENDED", "extra_permissions": ["jobs:read"]},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "SUSPENDED"

    suspended_login = await _login(client, created.json()["email"])
    assert suspended_login.status_code == 403

    catalog = await client.get("/api/v1/users/permissions/catalog", headers=headers)
    assert catalog.status_code == 200
    assert "ADMIN" in catalog.json()["roles"]

    service = UserService()
    await service.delete_user(user_id, admin.id)
    assert (await service.users.get_by_id(user_id)).status == UserStatus.DELETED
