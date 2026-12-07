"""Gateway Socket.IO : auth, présence, messages, signalisation WebRTC.

Architecture prête pour évolution Redis : la présence/les rooms sont en mémoire
pour le dev mono-instance ; un adapter Redis (pub/sub) peut être branché via
`socketio.AsyncRedisManager` sans changer les événements.
"""

from __future__ import annotations

import logging
from typing import Any

import socketio

from ...core.config import settings
from ...core.security import decode_token
from ...repositories.user_repo import UserRepository
from ...services.call_service import CallService
from ...services.messaging_service import MessagingService

logger = logging.getLogger(__name__)

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=settings.BACKEND_CORS_ORIGINS or ["http://localhost:3000"],
    logger=False,
    engineio_logger=False,
)

_user_repo = UserRepository()
# user_id -> set[sid]
_online: dict[str, set[str]] = {}


def _service() -> MessagingService:
    return MessagingService()


def _calls() -> CallService:
    return CallService()


def is_online(user_id: str) -> bool:
    return bool(_online.get(user_id))


async def _emit_presence(user_id: str) -> None:
    await sio.emit("presence:update", {"user_id": user_id, "online": is_online(user_id)})


async def _authenticate(environ: dict, auth: dict | None) -> str | None:
    token = (auth or {}).get("token")
    if not token:
        # Cookie (httpOnly access_token) envoy?e automatiquement par le navigateur.
        cookie_header = environ.get("HTTP_COOKIE", "")
        for part in cookie_header.split(";"):
            name, _, value = part.strip().partition("=")
            if name == "access_token" and value:
                token = value
                break
    if not token:
        query = environ.get("HTTP_AUTHORIZATION", "")
        if query.lower().startswith("bearer "):
            token = query[7:]
    if not token:
        return None
    try:
        payload = decode_token(token)
    except Exception:  # noqa: BLE001
        return None
    if payload.get("type") != "access":
        return None
    user = await _user_repo.get_by_id(payload["sub"])
    if user is None:
        return None
    return str(user.id)


@sio.event
async def connect(sid: str, environ: dict, auth: dict | None = None) -> bool:
    user_id = await _authenticate(environ, auth)
    if not user_id:
        return False
    await sio.save_session(sid, {"user_id": user_id})
    _online.setdefault(user_id, set()).add(sid)
    await sio.enter_room(sid, f"user:{user_id}")
    await _emit_presence(user_id)
    logger.info("socket connected user=%s sid=%s", user_id, sid)
    return True


@sio.event
async def disconnect(sid: str) -> None:
    session = await sio.get_session(sid)
    user_id = (session or {}).get("user_id")
    if not user_id:
        return
    sids = _online.get(user_id, set())
    sids.discard(sid)
    if not sids:
        _online.pop(user_id, None)
    await _emit_presence(user_id)
    logger.info("socket disconnected user=%s sid=%s", user_id, sid)


async def _current_user(sid: str):
    session = await sio.get_session(sid)
    user_id = (session or {}).get("user_id")
    if not user_id:
        return None
    return await _user_repo.get_by_id(user_id)


@sio.on("conversation:join")
async def conversation_join(sid: str, data: dict[str, Any]) -> dict:
    user = await _current_user(sid)
    if not user:
        return {"ok": False, "error": "unauthorized"}
    conversation_id = str(data.get("conversation_id", ""))
    try:
        await _service().get_conversation(user, conversation_id)
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)}
    await sio.enter_room(sid, f"conversation:{conversation_id}")
    return {"ok": True}


@sio.on("message:send")
async def message_send(sid: str, data: dict[str, Any]) -> dict:
    user = await _current_user(sid)
    if not user:
        return {"ok": False, "error": "unauthorized"}
    try:
        message = await _service().send_message(
            user,
            str(data.get("conversation_id", "")),
            str(data.get("body", "")),
            data.get("reply_to_id"),
            data.get("attachment_document_ids") or [],
        )
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)}

    payload = message.model_dump(mode="json")
    await sio.emit("message:new", payload, room=f"conversation:{message.conversation_id}")
    # notifier l'autre participant (room user:{id})
    conversation = await _service().conversations.get(message.conversation_id)
    if conversation:
        for participant_id in conversation.participants:
            pid = str(participant_id)
            if pid != str(user.id):
                await sio.emit("notification:new", {
                    "type": "NEW_MESSAGE",
                    "conversation_id": message.conversation_id,
                    "message": payload,
                }, room=f"user:{pid}")
    return {"ok": True, "message": payload}


@sio.on("message:typing")
async def message_typing(sid: str, data: dict[str, Any]) -> None:
    user = await _current_user(sid)
    if not user:
        return
    conversation_id = str(data.get("conversation_id", ""))
    await sio.emit(
        "message:typing",
        {
            "conversation_id": conversation_id,
            "user_id": str(user.id),
            "is_typing": bool(data.get("is_typing")),
        },
        room=f"conversation:{conversation_id}",
        skip_sid=sid,
    )


@sio.on("message:read")
async def message_read(sid: str, data: dict[str, Any]) -> dict:
    user = await _current_user(sid)
    if not user:
        return {"ok": False}
    conversation_id = str(data.get("conversation_id", ""))
    try:
        count = await _service().mark_read(user, conversation_id)
    except Exception:  # noqa: BLE001
        return {"ok": False}
    await sio.emit(
        "message:read",
        {"conversation_id": conversation_id, "user_id": str(user.id)},
        room=f"conversation:{conversation_id}",
    )
    return {"ok": True, "count": count}


@sio.on("message:edit")
async def message_edit(sid: str, data: dict[str, Any]) -> dict:
    user = await _current_user(sid)
    if not user:
        return {"ok": False}
    try:
        message = await _service().edit_message(user, str(data.get("message_id", "")), str(data.get("body", "")))
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)}
    payload = message.model_dump(mode="json")
    await sio.emit("message:updated", payload, room=f"conversation:{message.conversation_id}")
    return {"ok": True, "message": payload}


@sio.on("message:delete")
async def message_delete(sid: str, data: dict[str, Any]) -> dict:
    user = await _current_user(sid)
    if not user:
        return {"ok": False}
    try:
        message = await _service().delete_message(user, str(data.get("message_id", "")))
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)}
    payload = message.model_dump(mode="json")
    await sio.emit("message:updated", payload, room=f"conversation:{message.conversation_id}")
    return {"ok": True, "message": payload}


@sio.on("message:react")
async def message_react(sid: str, data: dict[str, Any]) -> dict:
    user = await _current_user(sid)
    if not user:
        return {"ok": False}
    try:
        message = await _service().react(user, str(data.get("message_id", "")), str(data.get("emoji", "👍")))
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)}
    payload = message.model_dump(mode="json")
    await sio.emit("message:updated", payload, room=f"conversation:{message.conversation_id}")
    return {"ok": True, "message": payload}


# ---------- WebRTC signaling ----------

async def _call_payload(data: dict[str, Any], user_id: str) -> dict[str, Any]:
    return {**data, "from_user_id": user_id}


async def _ensure_call_member(sid: str, conversation_id: str) -> tuple[Any, Any] | tuple[None, None]:
    user = await _current_user(sid)
    if not user:
        return None, None
    try:
        conversation = await _service().get_conversation(user, conversation_id)
    except Exception:  # noqa: BLE001
        return None, None
    return user, conversation


@sio.on("call:initiate")
async def call_initiate(sid: str, data: dict[str, Any]) -> dict:
    user, conversation = await _ensure_call_member(sid, str(data.get("conversation_id", "")))
    if not user or not conversation:
        return {"ok": False}
    callees = [str(p) for p in conversation.participants if str(p) != str(user.id)]
    call = await _calls().create(str(conversation.id), str(user.id), callees, str(data.get("type", "AUDIO")))
    payload = await _call_payload({**data, "call_id": call.id}, str(user.id))
    for participant_id in conversation.participants:
        if str(participant_id) != str(user.id):
            await sio.emit("call:incoming", payload, room=f"user:{participant_id}")
    return {"ok": True, "call_id": call.id}


@sio.on("call:accept")
async def call_accept(sid: str, data: dict[str, Any]) -> dict:
    user, conversation = await _ensure_call_member(sid, str(data.get("conversation_id", "")))
    if not user or not conversation:
        return {"ok": False}
    if data.get("call_id"):
        await _calls().update_status(str(data["call_id"]), "ACCEPTED")
    payload = await _call_payload(data, str(user.id))
    for participant_id in conversation.participants:
        if str(participant_id) != str(user.id):
            await sio.emit("call:accepted", payload, room=f"user:{participant_id}")
    return {"ok": True}


@sio.on("call:reject")
async def call_reject(sid: str, data: dict[str, Any]) -> dict:
    user, conversation = await _ensure_call_member(sid, str(data.get("conversation_id", "")))
    if not user or not conversation:
        return {"ok": False}
    if data.get("call_id"):
        await _calls().update_status(str(data["call_id"]), "REJECTED")
    payload = await _call_payload(data, str(user.id))
    for participant_id in conversation.participants:
        if str(participant_id) != str(user.id):
            await sio.emit("call:rejected", payload, room=f"user:{participant_id}")
    return {"ok": True}


@sio.on("call:sdp-offer")
async def call_sdp_offer(sid: str, data: dict[str, Any]) -> dict:
    user, conversation = await _ensure_call_member(sid, str(data.get("conversation_id", "")))
    if not user or not conversation:
        return {"ok": False}
    payload = await _call_payload(data, str(user.id))
    await sio.emit("call:sdp-offer", payload, room=f"conversation:{data.get('conversation_id')}", skip_sid=sid)
    return {"ok": True}


@sio.on("call:sdp-answer")
async def call_sdp_answer(sid: str, data: dict[str, Any]) -> dict:
    user, conversation = await _ensure_call_member(sid, str(data.get("conversation_id", "")))
    if not user or not conversation:
        return {"ok": False}
    payload = await _call_payload(data, str(user.id))
    await sio.emit("call:sdp-answer", payload, room=f"conversation:{data.get('conversation_id')}", skip_sid=sid)
    return {"ok": True}


@sio.on("call:ice-candidate")
async def call_ice_candidate(sid: str, data: dict[str, Any]) -> dict:
    user, conversation = await _ensure_call_member(sid, str(data.get("conversation_id", "")))
    if not user or not conversation:
        return {"ok": False}
    payload = await _call_payload(data, str(user.id))
    await sio.emit("call:ice-candidate", payload, room=f"conversation:{data.get('conversation_id')}", skip_sid=sid)
    return {"ok": True}


@sio.on("call:end")
async def call_end(sid: str, data: dict[str, Any]) -> dict:
    user, conversation = await _ensure_call_member(sid, str(data.get("conversation_id", "")))
    if not user or not conversation:
        return {"ok": False}
    if data.get("call_id"):
        status = "MISSED" if data.get("missed") else "ENDED"
        await _calls().update_status(str(data["call_id"]), status)
    payload = await _call_payload(data, str(user.id))
    await sio.emit("call:ended", payload, room=f"conversation:{data.get('conversation_id')}", skip_sid=sid)
    return {"ok": True}
