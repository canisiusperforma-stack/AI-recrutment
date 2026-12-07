"""Test de la route de santé (aucune dépendance externe requise)."""

import httpx
import pytest

from app.main import app


@pytest.mark.asyncio
async def test_health_endpoint_returns_200() -> None:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/health")

    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "AI Recruitment Platform"
    assert data["status"] in {"ok", "degraded"}
    assert set(data["dependencies"]) == {"mongodb", "redis"}
