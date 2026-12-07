"""Limitation de débit : Redis quand disponible, repli mémoire pour le dev local."""

import asyncio
import logging
import time
from collections import defaultdict

from .config import settings
from .exceptions import TooManyRequestsError

logger = logging.getLogger(__name__)

_memory: dict[str, list[float]] = defaultdict(list)
_lock = asyncio.Lock()


def reset_rate_limits() -> None:
    """Remet à zéro le repli mémoire (utilisé entre les tests)."""
    _memory.clear()


async def check_rate_limit(key: str, limit: int, window_seconds: int) -> None:
    """Lève TooManyRequestsError au-delà de `limit` occurrences dans la fenêtre."""
    try:
        if settings.ENVIRONMENT != "test":
            from .redis import get_redis

            redis = get_redis()
            count = await redis.incr(key)
            if count == 1:
                await redis.expire(key, window_seconds)
            if count > limit:
                raise TooManyRequestsError("Trop de tentatives. Réessayez plus tard.")
            return
    except TooManyRequestsError:
        raise
    except Exception as exc:  # noqa: BLE001 - repli mémoire si Redis est indisponible
        logger.warning("Redis indisponible pour le rate limit (%s), repli mémoire", exc)

    async with _lock:
        now = time.monotonic()
        hits = [hit for hit in _memory[key] if now - hit < window_seconds]
        if len(hits) >= limit:
            raise TooManyRequestsError("Trop de tentatives. Réessayez plus tard.")
        hits.append(now)
        _memory[key] = hits
