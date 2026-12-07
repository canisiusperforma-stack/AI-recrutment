"""Tests d'intégration : offres d'emploi, workflow, filtres et favoris."""

import uuid
from datetime import UTC, datetime, timedelta

import httpx
import pytest

from app.core.constants import JobStatus, Role, UserStatus
from app.core.security import hash_password
from app.models.user import User
from app.repositories.job_repo import JobRepository

PASSWORD = "JobsPass123!"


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
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _job_payload(**overrides) -> dict:
    return {
        "title": "Senior Product Designer",
        "description": "Concevez des expériences produit mémorables pour une plateforme SaaS en croissance.",
        "responsibilities": ["Concevoir des parcours utilisateurs", "Maintenir le design system"],
        "required_skills": ["Figma", "Design Systems", "UX Research"],
        "education_level": "Bac+5",
        "experience_years": 5,
        "location": "Paris, France",
        "remote": True,
        "employment_type": "CDI",
        "salary": {"min": 60000, "max": 80000, "currency": "EUR"},
        **overrides,
    }


@pytest.mark.asyncio
async def test_job_workflow_rh_to_admin_publication(client: httpx.AsyncClient) -> None:
    rh = await _user(Role.RH, "rh")
    admin = await _user(Role.ADMIN, "admin")
    rh_token = await _token(client, rh.email)
    admin_token = await _token(client, admin.email)

    created = await client.post("/api/v1/jobs/", headers=_auth(rh_token), json=_job_payload())
    assert created.status_code == 201, created.text
    job = created.json()
    assert job["status"] == "DRAFT"
    assert job["slug"] == "senior-product-designer"
    assert job["recruiter_id"] == str(rh.id)

    forbidden_publish = await client.post(
        f"/api/v1/jobs/{job['id']}/publish", headers=_auth(rh_token)
    )
    assert forbidden_publish.status_code in (403, 409)

    submitted = await client.post(
        f"/api/v1/jobs/{job['id']}/submit", headers=_auth(rh_token)
    )
    assert submitted.status_code == 200
    assert submitted.json()["status"] == "PENDING_REVIEW"

    # Le public ne voit pas une offre en attente.
    public_before = await client.get("/api/v1/jobs/")
    assert public_before.json()["total"] == 0

    published = await client.post(
        f"/api/v1/jobs/{job['id']}/publish", headers=_auth(admin_token)
    )
    assert published.status_code == 200, published.text
    assert published.json()["status"] == "PUBLISHED"
    assert published.json()["published_at"] is not None

    public_after = await client.get("/api/v1/jobs/")
    assert public_after.json()["total"] == 1
    assert public_after.json()["items"][0]["title"] == job["title"]


@pytest.mark.asyncio
async def test_search_filters_pagination_and_detail(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    token = await _token(client, admin.email)
    headers = _auth(token)

    for index in range(5):
        created = await client.post(
            "/api/v1/jobs/",
            headers=headers,
            json=_job_payload(
                title=f"Développeur Python {index}",
                location="Lyon" if index % 2 else "Paris",
                remote=bool(index % 2),
            ),
        )
        assert created.status_code == 201
        await client.post(f"/api/v1/jobs/{created.json()['id']}/publish", headers=headers)

    first_page = await client.get("/api/v1/jobs/", params={"page": 1, "page_size": 2})
    assert first_page.status_code == 200
    assert len(first_page.json()["items"]) == 2
    assert first_page.json()["total"] == 5
    assert first_page.json()["pages"] == 3

    filtered = await client.get(
        "/api/v1/jobs/",
        params={"q": "Python 3", "location": "Lyon", "remote": True, "experience_max": 5},
    )
    assert filtered.json()["total"] >= 1

    detail = await client.get(f"/api/v1/jobs/slug/{first_page.json()['items'][0]['slug']}")
    assert detail.status_code == 200
    assert detail.json()["views_count"] >= 1


@pytest.mark.asyncio
async def test_update_ownership_and_archiving(client: httpx.AsyncClient) -> None:
    rh = await _user(Role.RH, "rh")
    other_rh = await _user(Role.RH, "rh2")
    admin = await _user(Role.ADMIN, "admin")
    token = await _token(client, rh.email)
    other_token = await _token(client, other_rh.email)
    admin_token = await _token(client, admin.email)

    job = (await client.post("/api/v1/jobs/", headers=_auth(token), json=_job_payload())).json()
    updated = await client.patch(
        f"/api/v1/jobs/{job['id']}", headers=_auth(token), json={"title": "Product Designer Lead"}
    )
    assert updated.status_code == 200
    assert updated.json()["slug"] == "product-designer-lead"

    forbidden = await client.patch(
        f"/api/v1/jobs/{job['id']}", headers=_auth(other_token), json={"title": "Hijacked"}
    )
    assert forbidden.status_code == 403

    await client.post(f"/api/v1/jobs/{job['id']}/publish", headers=_auth(admin_token))
    suspended = await client.post(f"/api/v1/jobs/{job['id']}/suspend", headers=_auth(token))
    assert suspended.json()["status"] == "SUSPENDED"
    archived = await client.post(f"/api/v1/jobs/{job['id']}/archive", headers=_auth(token))
    assert archived.json()["status"] == "ARCHIVED"


@pytest.mark.asyncio
async def test_expired_offer_is_hidden_from_public(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    token = await _token(client, admin.email)
    expires = (datetime.now(UTC) - timedelta(days=1)).isoformat()
    job = (
        await client.post(
            "/api/v1/jobs/", headers=_auth(token), json=_job_payload(closes_at=expires)
        )
    ).json()
    await client.post(f"/api/v1/jobs/{job['id']}/publish", headers=_auth(token))

    public = await client.get("/api/v1/jobs/")
    assert public.json()["total"] == 0
    stored = await JobRepository().get_by_id(job["id"])
    assert stored is not None and stored.status == JobStatus.EXPIRED


@pytest.mark.asyncio
async def test_candidate_saved_jobs(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    candidate = await _user(Role.CANDIDATE, "candidate")
    admin_token = await _token(client, admin.email)
    candidate_token = await _token(client, candidate.email)

    job = (
        await client.post("/api/v1/jobs/", headers=_auth(admin_token), json=_job_payload())
    ).json()
    await client.post(f"/api/v1/jobs/{job['id']}/publish", headers=_auth(admin_token))

    saved = await client.post(
        f"/api/v1/jobs/{job['id']}/save", headers=_auth(candidate_token)
    )
    assert saved.json()["saved"] is True
    listed = await client.get("/api/v1/jobs/saved", headers=_auth(candidate_token))
    assert listed.json()["total"] == 1
    assert listed.json()["items"][0]["saved"] is True

    removed = await client.delete(
        f"/api/v1/jobs/{job['id']}/save", headers=_auth(candidate_token)
    )
    assert removed.json()["saved"] is False
    assert (await client.get("/api/v1/jobs/saved", headers=_auth(candidate_token))).json()["total"] == 0


@pytest.mark.asyncio
async def test_categories_permissions_and_crud(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    candidate = await _user(Role.CANDIDATE, "candidate")
    admin_token = await _token(client, admin.email)
    candidate_token = await _token(client, candidate.email)

    forbidden = await client.post(
        "/api/v1/categories/", headers=_auth(candidate_token), json={"name": "Design"}
    )
    assert forbidden.status_code == 403

    created = await client.post(
        "/api/v1/categories/", headers=_auth(admin_token), json={"name": "Design", "description": "UX & UI"}
    )
    assert created.status_code == 201
    assert created.json()["slug"] == "design"
    listed = await client.get("/api/v1/categories/")
    assert any(item["name"] == "Design" for item in listed.json())
