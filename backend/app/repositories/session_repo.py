"""Accès données de la collection `sessions` (tokens de rafraîchissement)."""

from datetime import datetime

from beanie import PydanticObjectId

from ..models import utcnow
from ..models.session import Session


class SessionRepository:
    async def create(
        self,
        *,
        user_id: PydanticObjectId,
        sid: str,
        family_id: str,
        refresh_token_hash: str,
        expires_at: datetime,
        access_jti: str | None = None,
        ip: str | None = None,
        user_agent: str | None = None,
    ) -> Session:
        session = Session(
            user_id=user_id,
            sid=sid,
            family_id=family_id,
            refresh_token_hash=refresh_token_hash,
            expires_at=expires_at,
            access_jti=access_jti,
            ip=ip,
            user_agent=user_agent,
        )
        await session.insert()
        return session

    async def get_by_refresh_hash(self, token_hash: str) -> Session | None:
        return await Session.find_one(Session.refresh_token_hash == token_hash)

    async def get_by_sid(self, sid: str) -> Session | None:
        return await Session.find_one(Session.sid == sid)

    async def revoke(self, session: Session) -> None:
        if session.revoked_at is None:
            session.revoked_at = utcnow()
            await session.save()

    async def revoke_family(self, user_id: PydanticObjectId, family_id: str) -> None:
        sessions = await Session.find(
            Session.user_id == user_id,
            Session.family_id == family_id,
            Session.revoked_at == None,
        ).to_list()
        for session in sessions:
            await self.revoke(session)

    async def revoke_all_for_user(self, user_id: PydanticObjectId) -> None:
        sessions = await Session.find(
            Session.user_id == user_id, Session.revoked_at == None
        ).to_list()
        for session in sessions:
            await self.revoke(session)

    async def set_access_jti(self, session: Session, jti: str) -> None:
        session.access_jti = jti
        await session.save()

    async def delete_expired(self) -> int:
        result = await Session.find(Session.expires_at < utcnow()).delete_all()
        return result.deleted_count
