"""Point d'entrée FastAPI de AI Recruitment Platform."""

from contextlib import asynccontextmanager

import socketio
from fastapi import FastAPI
from fastapi.responses import RedirectResponse

from .api.router import api_router
from .api.v1.health import health
from .core.config import settings
from .core.database import close_mongo, connect_to_mongo
from .core.logging import setup_logging
from .core.redis import close_redis, connect_to_redis
from .middleware.cors import add_cors
from .middleware.error_handler import add_exception_handlers
from .modules.messaging.gateway import sio


@asynccontextmanager
async def lifespan(_: FastAPI):
    setup_logging()
    await connect_to_mongo()
    await connect_to_redis()
    yield
    await close_redis()
    await close_mongo()


fastapi_app = FastAPI(
    title=settings.PROJECT_NAME,
    version="0.1.0",
    description="Plateforme intelligente de recrutement — API versionnée.",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url=f"{settings.API_V1_PREFIX}/docs",
    redoc_url=f"{settings.API_V1_PREFIX}/redoc",
    lifespan=lifespan,
)

add_cors(fastapi_app)
add_exception_handlers(fastapi_app)
fastapi_app.include_router(api_router, prefix=settings.API_V1_PREFIX)

# La passerelle Socket.IO sera montée à l'étape 7 du roadmap (temps réel).
# Voir `app/websocket/gateway.py`.


@fastapi_app.get("/", include_in_schema=False)
async def root() -> RedirectResponse:
    return RedirectResponse(url=f"{settings.API_V1_PREFIX}/docs")


@fastapi_app.get("/health", include_in_schema=False)
async def health_probe() -> dict:
    """Alias non versionné pour les sondes Docker / reverse proxy."""
    return await health()

# ASGI finale : Socket.IO (WebSocket) + FastAPI (REST).
app = socketio.ASGIApp(sio, fastapi_app)
