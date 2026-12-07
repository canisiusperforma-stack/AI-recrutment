"""Tests d'intégration : candidatures, documents privés et workflow."""

import io
import uuid
import zipfile

import httpx
import pytest

from app.core.constants import Role, UserStatus
from app.core.security import hash_password
from app.models.user import User
from app.repositories.notification_repo import NotificationRepository

PASSWORD = "ApplyPass123!"
PDF = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF"
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
JOB = {
    "title": "Product Designer",
    "company_name": "Nova Labs",
    "description": "Concevez des expériences produit mémorables pour notre plateforme SaaS.",
    "required_skills": ["Figma"],
    "location": "Paris",
    "employment_type": "CDI",
}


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


async def _published_job(client: httpx.AsyncClient, admin_token: str) -> dict:
    created = await client.post("/api/v1/jobs/", headers=_auth(admin_token), json=JOB)
    assert created.status_code == 201
    job = created.json()
    published = await client.post(f"/api/v1/jobs/{job['id']}/publish", headers=_auth(admin_token))
    assert published.status_code == 200
    return job


async def _upload_cv(client: httpx.AsyncClient, token: str, name: str = "cv.pdf") -> dict:
    response = await client.post(
        "/api/v1/documents/upload",
        headers=_auth(token),
        files={"file": (name, PDF, "application/pdf")},
        data={"document_type": "CV", "is_primary": "true"},
    )
    assert response.status_code == 201, response.text
    return response.json()


@pytest.mark.asyncio
async def test_full_application_workflow(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    candidate = await _user(Role.CANDIDATE, "candidate")
    admin_token = await _token(client, admin.email)
    candidate_token = await _token(client, candidate.email)

    job = await _published_job(client, admin_token)
    cv = await _upload_cv(client, candidate_token)

    created = await client.post(
        "/api/v1/applications/",
        headers=_auth(candidate_token),
        json={
            "job_id": job["id"],
            "cv_document_id": cv["id"],
            "cover_letter_text": "Je suis très motivé par ce poste.",
        },
    )
    assert created.status_code == 201, created.text
    application = created.json()
    assert application["status"] == "SUBMITTED"
    assert len(application["timeline"]) == 1
    assert application["job_title"] == job["title"]

    duplicate = await client.post(
        "/api/v1/applications/",
        headers=_auth(candidate_token),
        json={"job_id": job["id"], "cv_document_id": cv["id"]},
    )
    assert duplicate.status_code == 409

    listed = await client.get("/api/v1/applications/", headers=_auth(candidate_token))
    assert listed.json()["total"] == 1

    recruiter_list = await client.get("/api/v1/applications/", headers=_auth(admin_token))
    assert recruiter_list.json()["total"] == 1

    forbidden = await client.patch(
        f"/api/v1/applications/{application['id']}/status",
        headers=_auth(candidate_token),
        json={"status": "UNDER_REVIEW"},
    )
    assert forbidden.status_code == 403

    reviewed = await client.patch(
        f"/api/v1/applications/{application['id']}/status",
        headers=_auth(admin_token),
        json={"status": "UNDER_REVIEW", "note": "Revue initiale"},
    )
    assert reviewed.status_code == 200
    assert reviewed.json()["status"] == "UNDER_REVIEW"
    assert len(reviewed.json()["timeline"]) == 2

    invalid = await client.patch(
        f"/api/v1/applications/{application['id']}/status",
        headers=_auth(admin_token),
        json={"status": "ACCEPTED"},
    )
    assert invalid.status_code == 409  # UNDER_REVIEW -> ACCEPTED non autorisé

    shortlisted = await client.patch(
        f"/api/v1/applications/{application['id']}/status",
        headers=_auth(admin_token),
        json={"status": "SHORTLISTED"},
    )
    assert shortlisted.status_code == 200
    assert (await client.patch(
        f"/api/v1/applications/{application['id']}/status",
        headers=_auth(admin_token),
        json={"status": "ACCEPTED"},
    )).status_code == 200

    commented = await client.post(
        f"/api/v1/applications/{application['id']}/comments",
        headers=_auth(admin_token),
        json={"text": "Profil excellent, à contacter rapidement."},
    )
    assert commented.status_code == 200
    assert len(commented.json()["comments"]) == 1

    stats = await client.get("/api/v1/applications/stats", headers=_auth(candidate_token))
    assert stats.json()["total"] == 1
    assert stats.json()["by_status"]["ACCEPTED"] == 1

    notifications = await NotificationRepository().list_for_user(candidate.id)
    assert any(item.type == "APPLICATION_STATUS" for item in notifications)


@pytest.mark.asyncio
async def test_document_validation_and_secure_download(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    other = await _user(Role.CANDIDATE, "other")
    admin_token = await _token(client, admin.email)
    other_token = await _token(client, other.email)

    bad_mime = await client.post(
        "/api/v1/documents/upload",
        headers=_auth(admin_token),
        files={"file": ("cv.pdf", b"not a pdf", "application/pdf")},
        data={"document_type": "CV"},
    )
    assert bad_mime.status_code == 400

    wrong_extension = await client.post(
        "/api/v1/documents/upload",
        headers=_auth(admin_token),
        files={"file": ("cv.exe", b"MZ binary", "application/octet-stream")},
        data={"document_type": "CV"},
    )
    assert wrong_extension.status_code == 400

    malicious = await client.post(
        "/api/v1/documents/upload",
        headers=_auth(admin_token),
        files={"file": ("cv.pdf", PDF + b"/JavaScript", "application/pdf")},
        data={"document_type": "CV"},
    )
    assert malicious.status_code == 400

    cv1 = await _upload_cv(client, admin_token)
    cv2 = await _upload_cv(client, admin_token)
    assert cv1["version"] == 1
    assert cv2["version"] == 2
    assert cv1["is_primary"] is True

    downloaded = await client.get(
        f"/api/v1/documents/{cv1['id']}/download", headers=_auth(admin_token)
    )
    assert downloaded.status_code == 200
    assert downloaded.content == PDF

    denied = await client.get(
        f"/api/v1/documents/{cv1['id']}/download", headers=_auth(other_token)
    )
    assert denied.status_code == 403

    deleted = await client.delete(
        f"/api/v1/documents/{cv1['id']}", headers=_auth(admin_token)
    )
    assert deleted.status_code == 204
    assert (await client.get(
        f"/api/v1/documents/{cv1['id']}/download", headers=_auth(admin_token)
    )).status_code == 404


@pytest.mark.asyncio
async def test_docx_and_image_upload(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    token = await _token(client, admin.email)

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("[Content_Types].xml", "<Types/>")
        archive.writestr("word/document.xml", "<document/>")
    docx = await client.post(
        "/api/v1/documents/upload",
        headers=_auth(token),
        files={
            "file": (
                "cv.docx",
                buffer.getvalue(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        data={"document_type": "CV"},
    )
    assert docx.status_code == 201, docx.text

    image = await client.post(
        "/api/v1/documents/upload",
        headers=_auth(token),
        files={"file": ("photo.png", PNG, "image/png")},
        data={"document_type": "OTHER"},
    )
    assert image.status_code == 201, image.text


@pytest.mark.asyncio
async def test_interview_scheduling(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    candidate = await _user(Role.CANDIDATE, "candidate")
    admin_token = await _token(client, admin.email)
    candidate_token = await _token(client, candidate.email)

    job = await _published_job(client, admin_token)
    cv = await _upload_cv(client, candidate_token)
    application = await client.post(
        "/api/v1/applications/",
        headers=_auth(candidate_token),
        json={"job_id": job["id"], "cv_document_id": cv["id"]},
    )

    scheduled = await client.post(
        "/api/v1/interviews/",
        headers=_auth(admin_token),
        json={
            "application_id": application.json()["id"],
            "type": "VIDEO",
            "scheduled_at": "2026-12-20T10:00:00",
            "duration_min": 45,
        },
    )
    assert scheduled.status_code == 201, scheduled.text
    assert scheduled.json()["status"] == "SCHEDULED"

    listed = await client.get("/api/v1/interviews/", headers=_auth(admin_token))
    assert len(listed.json()) == 1

    cancelled = await client.patch(
        f"/api/v1/interviews/{scheduled.json()['id']}?status=CANCELLED",
        headers=_auth(admin_token),
    )
    assert cancelled.json()["status"] == "CANCELLED"
