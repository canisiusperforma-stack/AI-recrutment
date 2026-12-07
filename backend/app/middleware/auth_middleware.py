"""Middleware d'authentification (structure prête, activation à l'étape 2/roadmap).

Le contrôle effectif se fera via les dépendances `api.deps.require_permissions`.
Ce middleware ne fait pour l'instant que propager la requête.
"""

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        # TODO étape 2 : extraire le Bearer token, le décoder et attacher
        # `request.state.user_id` / `request.state.role`.
        return await call_next(request)
