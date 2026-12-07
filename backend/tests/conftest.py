"""Fixtures partagées pour pytest (base MongoDB dédiée aux tests)."""

import os

os.environ["ENVIRONMENT"] = "test"
os.environ["MONGODB_DB"] = "ai_recruitment_test"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-with-at-least-32-bytes-of-entropy"
os.environ["DEBUG"] = "false"

import httpx
import pytest_asyncio

from app.core.database import close_mongo, connect_to_mongo, drop_test_database
from app.core.rate_limit import reset_rate_limits
from app.core.redis import close_redis, connect_to_redis
from app.main import app


@pytest_asyncio.fixture
async def client():
    reset_rate_limits()
    await drop_test_database()
    await connect_to_mongo()
    await connect_to_redis()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as http_client:
        yield http_client
    await close_redis()
    await close_mongo()
    await drop_test_database()
