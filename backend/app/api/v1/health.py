"""Route de vérification de santé (dépendances optionnelles : dégradé, pas 500)."""

import logging
from datetime import UTC, datetime

from fastapi import APIRouter

from ...core import database as mongo
from ...core import redis as cache
from ...core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(tags=["health"])


@router.get("/health", summary="État du service")
async def health() -> dict:
    mongo_ok = await mongo.ping_mongo()
    redis_ok = await cache.ping_redis()
    status = "ok" if mongo_ok and redis_ok else "degraded"
    logger.info("Health check: %s", status)
    return {
        "status": status,
        "service": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT,
        "version": "0.1.0",
        "timestamp": datetime.now(UTC).isoformat(),
        "dependencies": {"mongodb": mongo_ok, "redis": redis_ok},
    }
