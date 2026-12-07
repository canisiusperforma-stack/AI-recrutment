"""Client Redis asynchrone partagé (cache, rate limit, files d'attente)."""

import redis.asyncio as aioredis

from .config import settings

_client: aioredis.Redis | None = None


async def connect_to_redis() -> None:
    global _client
    _client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)


async def close_redis() -> None:
    global _client
    if _client is not None:
        await _client.aclose()
    _client = None


def get_redis() -> aioredis.Redis:
    if _client is None:
        raise RuntimeError("Redis n'est pas connecté")
    return _client


async def ping_redis() -> bool:
    try:
        await get_redis().ping()
        return True
    except Exception:  # noqa: BLE001 - un health check doit toujours dégrader proprement
        return False
