"""Tests IA : matching explicable + analyse CV (best effort selon dépendances)."""

import io
import uuid

import httpx
import pytest

from app.core.constants import Role, UserStatus
from app.core.security import hash_password
from app.models.user import User
from app.modules.ai.matching import compute_match

PASSWORD = "AiPass123!"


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


def test_matching_is_explainable_and_non_discriminatory() -> None:
    profile = {
        "skills": ["python", "fastapi", "mongodb", "docker"],
        "experiences": ["Développeur Python chez Acme 2022-2024", "Stage backend FastAPI 2021"],
        "education": ["Master Informatique"],
        "degrees": ["Master Informatique"],
        "certifications": ["AWS Certified Cloud Practitioner"],
        "languages": ["français", "anglais"],
    }
    job = {
        "description": "Développement backend Python FastAPI",
        "requirements": "MongoDB Docker",
        "required_skills": ["python", "fastapi", "mongodb", "react"],
        "nice_to_have_skills": ["docker"],
    }
    result = compute_match(profile, job)
    assert 0 <= result["score"] <= 100
    assert "python" in result["matched_skills"]
    assert "react" in result["missing_skills"]
    assert result["summary"]
    assert result["recommendation"]
    assert "aucun rejet automatique" in result["summary"].lower()
    # pas d'attribut sensible en sortie
    serialized = str(result).lower()
    import re
    for forbidden in ["age", "sexe", "gender", "religion", "origine", "ethnie", "naissance"]:
        assert not re.search(rf"\b{forbidden}\b", serialized)


@pytest.mark.asyncio
async def test_match_endpoint_returns_explanation(client: httpx.AsyncClient) -> None:
    admin = await _user(Role.ADMIN, "admin")
    candidate = await _user(Role.CANDIDATE, "cand")
    admin_token = await _token(client, admin.email)
    cand_token = await _token(client, candidate.email)

    # Créer offre publiée
    created = await client.post(
        "/api/v1/jobs/",
        headers=_auth(admin_token),
        json={
            "title": "Développeur Backend",
            "company_name": "Nova Labs",
            "description": "Développement d'API Python FastAPI et MongoDB.",
            "requirements": "Expérience backend, Docker apprécié.",
            "required_skills": ["python", "fastapi", "mongodb"],
            "nice_to_have_skills": ["docker"],
            "location": "Paris",
            "employment_type": "CDI",
        },
    )
    assert created.status_code == 201
    job = created.json()
    await client.post(f"/api/v1/jobs/{job['id']}/publish", headers=_auth(admin_token))

    # Upload CV (PDF minimal)
    pdf = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF"
    upload = await client.post(
        "/api/v1/documents/upload",
        headers=_auth(cand_token),
        files={"file": ("cv.pdf", pdf, "application/pdf")},
        data={"document_type": "CV", "is_primary": "true"},
    )
    assert upload.status_code == 201
    cv = upload.json()

    # Candidature
    application = await client.post(
        "/api/v1/applications/",
        headers=_auth(cand_token),
        json={"job_id": job["id"], "cv_document_id": cv["id"]},
    )
    assert application.status_code == 201
    app_id = application.json()["id"]

    # Matching explicite
    match = await client.post(f"/api/v1/ai/match/{app_id}", headers=_auth(admin_token))
    assert match.status_code == 200, match.text
    body = match.json()
    assert body["status"] == "DONE"
    assert body["score"] is not None
    assert body["explanation"]["summary"]
    assert "aucun rejet automatique" in body["explanation"]["summary"].lower()

    fetched = await client.get(f"/api/v1/ai/match/{app_id}", headers=_auth(admin_token))
    assert fetched.status_code == 200
    assert fetched.json()["score"] == body["score"]


@pytest.mark.asyncio
async def test_cv_analysis_endpoint_handles_supported_or_missing_dependency(client: httpx.AsyncClient) -> None:
    candidate = await _user(Role.CANDIDATE, "cand")
    token = await _token(client, candidate.email)

    # DOCX si python-docx disponible, sinon PDF minimal
    try:
        import docx

        buf = io.BytesIO()
        d = docx.Document()
        d.add_paragraph("Jean Dupont")
        d.add_paragraph("jean.dupont@example.com | +33 6 12 34 56 78")
        d.add_paragraph("Compétences: Python, FastAPI, MongoDB, Docker")
        d.add_paragraph("Expérience: Développeur Python 2022-2024")
        d.add_paragraph("Formation: Master Informatique")
        d.add_paragraph("Langues: Français, Anglais")
        content = buf.getvalue() if buf.getvalue() else b""
        # Need to actually save
        buf2 = io.BytesIO()
        d.save(buf2)
        content = buf2.getvalue()
        filename = "cv.docx"
        mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    except Exception:  # noqa: BLE001
        content = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF"
        filename = "cv.pdf"
        mime = "application/pdf"

    upload = await client.post(
        "/api/v1/documents/upload",
        headers=_auth(token),
        files={"file": (filename, content, mime)},
        data={"document_type": "CV", "is_primary": "true"},
    )
    assert upload.status_code == 201
    doc_id = upload.json()["id"]

    # Lancer analyse (BackgroundTask)
    started = await client.post(f"/api/v1/ai/cv/{doc_id}/analyze", headers=_auth(token))
    assert started.status_code == 200

    got = await client.get(f"/api/v1/ai/cv/{doc_id}", headers=_auth(token))
    assert got.status_code == 200
    body = got.json()
    assert body["status"] in {"PENDING", "PROCESSING", "DONE", "FAILED"}
    # Si DONE, structure présente
    if body["status"] == "DONE":
        assert "skills" in body["extracted"]
