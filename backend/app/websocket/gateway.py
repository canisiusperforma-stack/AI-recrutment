"""Passerelle Socket.IO (structure prête, montage à l'étape 7 du roadmap).

Les événements et les rooms seront déclarés dans `events.py` / `rooms.py`.
"""

import socketio

from ..core.config import settings

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=settings.BACKEND_CORS_ORIGINS,
)

# ASGIApp exposé plus tard avec `other_asgi_app=app` pour partager le port HTTP.
socket_app = socketio.ASGIApp(sio, socketio_path="socket.io")
