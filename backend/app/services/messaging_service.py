"""Cas d'utilisation messagerie : conversations, messages, permissions."""

from beanie import PydanticObjectId

from ..core.constants import Role
from ..core.exceptions import ForbiddenError, NotFoundError
from ..models import utcnow
from ..models.conversation import Conversation
from ..models.message import Attachment, Message, Reaction
from ..models.user import User
from ..repositories.candidate_repo import CandidateRepository
from ..repositories.conversation_repo import ConversationRepository
from ..repositories.document_repo import DocumentRepository
from ..repositories.message_repo import MessageRepository
from ..repositories.user_repo import UserRepository
from ..schemas.conversation import ConversationList, ConversationOut, ParticipantOut
from ..schemas.message import AttachmentOut, MessageList, MessageOut, ReactionOut


class MessagingService:
    def __init__(self) -> None:
        self.conversations = ConversationRepository()
        self.messages = MessageRepository()
        self.users = UserRepository()
        self.candidates = CandidateRepository()
        self.documents = DocumentRepository()

    async def _display_name(self, user: User) -> str:
        profile = await self.candidates.get_by_user_id(user.id)  # type: ignore[arg-type]
        if profile:
            return f"{profile.first_name} {profile.last_name}".strip()
        return user.email.split("@")[0]

    async def _participant_out(self, user: User) -> ParticipantOut:
        return ParticipantOut(
            id=str(user.id),
            email=user.email,
            role=user.role.value,
            name=await self._display_name(user),
            avatar_url=getattr(user, "avatar_url", None),
        )

    async def _conversation_out(self, conversation: Conversation, current_user_id: str) -> ConversationOut:
        participants: list[ParticipantOut] = []
        for participant_id in conversation.participants:
            user = await self.users.get_by_id(participant_id)
            if user:
                participants.append(await self._participant_out(user))
        unread = await self.messages.unread_count(conversation.id, current_user_id)  # type: ignore[arg-type]
        return ConversationOut(
            id=str(conversation.id),
            participants=participants,
            last_message_text=conversation.last_message_text,
            last_message_at=conversation.last_message_at,
            unread_count=unread,
            created_at=conversation.created_at,
            updated_at=conversation.updated_at,
        )

    async def _message_out(self, message: Message) -> MessageOut:
        sender = await self.users.get_by_id(message.sender_id)
        return MessageOut(
            id=str(message.id),
            conversation_id=str(message.conversation_id),
            sender_id=str(message.sender_id),
            sender_name=await self._display_name(sender) if sender else "Utilisateur",
            body="" if message.deleted_at else message.body,
            type="DELETED" if message.deleted_at else message.type,
            attachments=[AttachmentOut.model_validate(a.model_dump()) for a in message.attachments],
            reply_to_id=str(message.reply_to_id) if message.reply_to_id else None,
            reactions=[ReactionOut.model_validate(r.model_dump()) for r in message.reactions],
            delivered_to=message.delivered_to,
            read_by=message.read_by,
            edited_at=message.edited_at,
            deleted_at=message.deleted_at,
            created_at=message.created_at,
        )

    def _assert_participant(self, conversation: Conversation, user_id: PydanticObjectId) -> None:
        if user_id not in conversation.participants:
            raise ForbiddenError("Accès refusé à cette conversation")

    async def create_or_get(self, user: User, other_user_id: str) -> ConversationOut:
        other = await self.users.get_by_id(PydanticObjectId(other_user_id))
        if other is None or str(other.id) == str(user.id):
            raise NotFoundError("Utilisateur introuvable")
        # Un candidat ne peut pas ouvrir une conversation avec un autre candidat.
        if user.role == Role.CANDIDATE and other.role == Role.CANDIDATE:
            raise ForbiddenError("Les candidats ne peuvent pas se contacter entre eux")
        conversation = await self.conversations.create(user.id, other.id)  # type: ignore[arg-type]
        return await self._conversation_out(conversation, str(user.id))

    async def list_conversations(self, user: User) -> ConversationList:
        items = await self.conversations.list_for_user(user.id)  # type: ignore[arg-type]
        return ConversationList(
            items=[await self._conversation_out(item, str(user.id)) for item in items],
            total=len(items),
        )

    async def get_conversation(self, user: User, conversation_id: str) -> Conversation:
        conversation = await self.conversations.get(conversation_id)
        if conversation is None:
            raise NotFoundError("Conversation introuvable")
        self._assert_participant(conversation, user.id)  # type: ignore[arg-type]
        return conversation

    async def list_messages(
        self, user: User, conversation_id: str, page: int = 1, page_size: int = 50
    ) -> MessageList:
        conversation = await self.get_conversation(user, conversation_id)
        items, total = await self.messages.list(conversation.id, page, page_size)  # type: ignore[arg-type]
        return MessageList(
            items=[await self._message_out(item) for item in items],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def send_message(
        self,
        user: User,
        conversation_id: str,
        body: str,
        reply_to_id: str | None = None,
        attachment_document_ids: list[str] | None = None,
    ) -> MessageOut:
        conversation = await self.get_conversation(user, conversation_id)
        attachments: list[Attachment] = []
        for doc_id in attachment_document_ids or []:
            doc = await self.documents.get(doc_id)
            if doc is None or doc.owner_id != user.id:
                raise ForbiddenError("Pièce jointe invalide")
            attachments.append(
                Attachment(
                    document_id=str(doc.id),
                    filename=doc.filename,
                    mime_type=doc.mime_type,
                    size=doc.size,
                )
            )
        if not body.strip() and not attachments:
            raise ForbiddenError("Message vide")

        reply_oid = None
        if reply_to_id:
            reply = await self.messages.get(reply_to_id)
            if reply and reply.conversation_id == conversation.id:
                reply_oid = reply.id

        message = Message(
            conversation_id=conversation.id,  # type: ignore[arg-type]
            sender_id=user.id,  # type: ignore[arg-type]
            body=body.strip(),
            type="FILE" if attachments and not body.strip() else "TEXT",
            attachments=attachments,
            reply_to_id=reply_oid,
            delivered_to=[str(user.id)],
            read_by=[str(user.id)],
        )
        await message.insert()

        conversation.last_message_text = (message.body or "Pièce jointe")[:120]
        conversation.last_message_at = message.created_at
        conversation.updated_at = utcnow()
        await conversation.save()
        return await self._message_out(message)

    async def mark_read(self, user: User, conversation_id: str) -> int:
        conversation = await self.get_conversation(user, conversation_id)
        uid = str(user.id)
        messages = await Message.find(
            Message.conversation_id == conversation.id,
            {"read_by": {"$ne": uid}},
        ).to_list()
        for message in messages:
            if uid not in message.read_by:
                message.read_by.append(uid)
                if uid not in message.delivered_to:
                    message.delivered_to.append(uid)
                await message.save()
        return len(messages)

    async def edit_message(self, user: User, message_id: str, body: str) -> MessageOut:
        message = await self.messages.get(message_id)
        if message is None:
            raise NotFoundError("Message introuvable")
        if str(message.sender_id) != str(user.id):
            raise ForbiddenError("Vous ne pouvez modifier que vos messages")
        message.body = body.strip()
        message.edited_at = utcnow()
        await message.save()
        return await self._message_out(message)

    async def delete_message(self, user: User, message_id: str) -> MessageOut:
        message = await self.messages.get(message_id)
        if message is None:
            raise NotFoundError("Message introuvable")
        if str(message.sender_id) != str(user.id) and user.role != Role.ADMIN:
            raise ForbiddenError("Suppression non autorisée")
        message.deleted_at = utcnow()
        message.body = ""
        await message.save()
        return await self._message_out(message)

    async def react(self, user: User, message_id: str, emoji: str) -> MessageOut:
        message = await self.messages.get(message_id)
        if message is None:
            raise NotFoundError("Message introuvable")
        conversation = await self.conversations.get(str(message.conversation_id))
        if conversation is None:
            raise NotFoundError("Conversation introuvable")
        self._assert_participant(conversation, user.id)  # type: ignore[arg-type]
        uid = str(user.id)
        existing = next((r for r in message.reactions if r.user_id == uid and r.emoji == emoji), None)
        if existing:
            message.reactions = [r for r in message.reactions if not (r.user_id == uid and r.emoji == emoji)]
        else:
            message.reactions.append(Reaction(user_id=uid, emoji=emoji))
        await message.save()
        return await self._message_out(message)

    async def search_users(self, user: User, query: str) -> list[ParticipantOut]:
        # Simple search over users; candidates cannot discover other candidates.
        needle = query.lower().strip()
        if len(needle) < 2:
            return []
        users = await User.find({"status": "ACTIVE"}).limit(50).to_list()
        results: list[ParticipantOut] = []
        for candidate in users:
            if str(candidate.id) == str(user.id):
                continue
            if user.role == Role.CANDIDATE and candidate.role == Role.CANDIDATE:
                continue
            hay = candidate.email.lower()
            name = await self._display_name(candidate)
            if needle in hay or needle in name.lower():
                results.append(ParticipantOut(id=str(candidate.id), email=candidate.email, role=candidate.role.value, name=name, avatar_url=getattr(candidate, "avatar_url", None)))
        return results[:20]
