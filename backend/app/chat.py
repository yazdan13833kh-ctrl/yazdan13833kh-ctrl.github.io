from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Callable
from uuid import UUID, uuid4

from fastapi import Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import (
    Channel,
    ChannelMembership,
    Conversation,
    ConversationMember,
    Message,
    MessageReceipt,
    Role,
    Team,
    TeamMembership,
    User,
)
from .schemas import (
    ChatContactRead,
    ConversationCreate,
    ConversationRead,
    MessageCreate,
    MessageRead,
)

VOICE_RETENTION_DAYS = 30
VOICE_MAX_SECONDS = 60
VOICE_MAX_BYTES = 10 * 1024 * 1024
VOICE_MIME_TYPES = {
    "audio/aac": ".aac",
    "audio/mp4": ".m4a",
    "audio/mpeg": ".mp3",
    "audio/ogg": ".ogg",
    "audio/wav": ".wav",
    "audio/webm": ".webm",
}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(value: datetime) -> datetime:
    return value if value.tzinfo is not None else value.replace(tzinfo=timezone.utc)


def _media_root() -> Path:
    root = Path(os.getenv("CHAT_MEDIA_DIR", "./private_media")).resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def _is_admin(user: User) -> bool:
    return user.role in (Role.OWNER.value, Role.ADMIN.value)


def _accessible_channel(db: Session, user: User, channel_id: int) -> Channel | None:
    channel = db.scalar(
        select(Channel).where(
            Channel.id == channel_id,
            Channel.tenant_id == user.tenant_id,
            Channel.status == "active",
        )
    )
    if channel is None:
        return None
    if _is_admin(user):
        return channel
    explicit = db.scalar(
        select(ChannelMembership.id).where(
            ChannelMembership.tenant_id == user.tenant_id,
            ChannelMembership.channel_id == channel.id,
            ChannelMembership.user_id == user.id,
        )
    )
    if explicit is not None:
        return channel
    if channel.team_id is None:
        return None
    team_membership = db.scalar(
        select(TeamMembership.id)
        .join(Team, Team.id == TeamMembership.team_id)
        .where(
            TeamMembership.tenant_id == user.tenant_id,
            TeamMembership.team_id == channel.team_id,
            TeamMembership.user_id == user.id,
            Team.status == "active",
        )
    )
    return channel if team_membership is not None else None


def _conversation_for_key(
    db: Session, user: User, key: str
) -> tuple[Conversation | None, Channel | None, list[int]]:
    if key.startswith("channel-"):
        try:
            channel_id = int(key.removeprefix("channel-"))
        except ValueError:
            raise HTTPException(status_code=404, detail="گفت‌وگو یافت نشد")
        channel = _accessible_channel(db, user, channel_id)
        if channel is None:
            raise HTTPException(status_code=404, detail="کانال در محدوده دسترسی یافت نشد")
        if channel.team_id is None:
            member_ids = list(
                db.scalars(
                    select(ChannelMembership.user_id).where(
                        ChannelMembership.tenant_id == user.tenant_id,
                        ChannelMembership.channel_id == channel.id,
                    )
                )
            )
        else:
            member_ids = list(
                db.scalars(
                    select(TeamMembership.user_id)
                    .join(User, User.id == TeamMembership.user_id)
                    .where(
                        TeamMembership.tenant_id == user.tenant_id,
                        TeamMembership.team_id == channel.team_id,
                        User.status == "active",
                    )
                )
            )
            explicit_ids = db.scalars(
                select(ChannelMembership.user_id).where(
                    ChannelMembership.tenant_id == user.tenant_id,
                    ChannelMembership.channel_id == channel.id,
                )
            )
            member_ids = sorted(set(member_ids).union(explicit_ids))
        if _is_admin(user):
            member_ids.append(user.id)
        return None, channel, sorted(set(member_ids))
    try:
        conversation_id = int(key)
    except ValueError:
        raise HTTPException(status_code=404, detail="گفت‌وگو یافت نشد")
    conversation = db.scalar(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.tenant_id == user.tenant_id,
            Conversation.status == "active",
        )
    )
    if conversation is None:
        raise HTTPException(status_code=404, detail="گفت‌وگو یافت نشد")
    member_ids = list(
        db.scalars(
            select(ConversationMember.user_id).where(
                ConversationMember.tenant_id == user.tenant_id,
                ConversationMember.conversation_id == conversation.id,
            )
        )
    )
    if user.id not in member_ids:
        raise HTTPException(status_code=404, detail="گفت‌وگو یافت نشد")
    return conversation, None, member_ids


def _message_payload(db: Session, message: Message) -> dict:
    sender = db.get(User, message.sender_user_id)
    receipts = list(
        db.scalars(select(MessageReceipt).where(MessageReceipt.message_id == message.id))
    )
    return {
        "id": message.id,
        "conversation_id": message.conversation_id,
        "channel_id": message.channel_id,
        "sender_user_id": message.sender_user_id,
        "sender_display_name": sender.display_name if sender else "کاربر حذف‌شده",
        "client_message_id": message.client_message_id,
        "kind": message.kind,
        "body": message.body,
        "voice_size_bytes": message.voice_size_bytes,
        "voice_duration_seconds": message.voice_duration_seconds,
        "voice_available": bool(message.voice_storage_key)
        and (message.expires_at is None or _as_utc(message.expires_at) > _now()),
        "created_at": message.created_at.isoformat(),
        "expires_at": message.expires_at.isoformat() if message.expires_at else None,
        "delivered_count": sum(receipt.delivered_at is not None for receipt in receipts),
        "read_count": sum(receipt.read_at is not None for receipt in receipts),
    }


def register_chat_routes(app, get_db: Callable, current_user: Callable, audit: Callable) -> None:
    @app.get("/api/v1/chat/conversations", response_model=list[ConversationRead])
    def list_conversations(user: User = Depends(current_user), db: Session = Depends(get_db)):
        items: list[dict] = []
        conversations = db.scalars(
            select(Conversation)
            .join(ConversationMember, ConversationMember.conversation_id == Conversation.id)
            .where(
                Conversation.tenant_id == user.tenant_id,
                Conversation.status == "active",
                ConversationMember.user_id == user.id,
            )
            .order_by(Conversation.id.desc())
        ).unique()
        for conversation in conversations:
            members = list(
                db.scalars(
                    select(User)
                    .join(ConversationMember, ConversationMember.user_id == User.id)
                    .where(
                        ConversationMember.conversation_id == conversation.id,
                        ConversationMember.tenant_id == user.tenant_id,
                        User.status == "active",
                    )
                    .order_by(User.display_name)
                )
            )
            last_message = db.scalar(
                select(Message)
                .where(Message.conversation_id == conversation.id)
                .order_by(Message.id.desc())
                .limit(1)
            )
            items.append(
                {
                    "key": str(conversation.id),
                    "kind": conversation.kind,
                    "title": conversation.title,
                    "member_user_ids": [member.id for member in members],
                    "member_names": [member.display_name for member in members],
                    "updated_at": last_message.created_at.isoformat() if last_message else None,
                }
            )
        channels = db.scalars(
            select(Channel)
            .where(Channel.tenant_id == user.tenant_id, Channel.status == "active")
            .order_by(Channel.id)
        )
        for channel in channels:
            if _accessible_channel(db, user, channel.id) is None:
                continue
            _, _, member_ids = _conversation_for_key(db, user, f"channel-{channel.id}")
            members = (
                list(
                    db.scalars(
                        select(User)
                        .where(User.id.in_(member_ids), User.status == "active")
                        .order_by(User.display_name)
                    )
                )
                if member_ids
                else []
            )
            last_message = db.scalar(
                select(Message)
                .where(Message.channel_id == channel.id)
                .order_by(Message.id.desc())
                .limit(1)
            )
            items.append(
                {
                    "key": f"channel-{channel.id}",
                    "kind": "channel",
                    "title": channel.name,
                    "member_user_ids": [member.id for member in members],
                    "member_names": [member.display_name for member in members],
                    "channel_id": channel.id,
                    "channel_name": channel.name,
                    "updated_at": last_message.created_at.isoformat() if last_message else None,
                }
            )
        items.sort(key=lambda item: item["updated_at"] or "", reverse=True)
        return items

    @app.get("/api/v1/chat/contacts", response_model=list[ChatContactRead])
    def list_chat_contacts(user: User = Depends(current_user), db: Session = Depends(get_db)):
        query = select(User).where(
            User.tenant_id == user.tenant_id,
            User.status == "active",
            User.id != user.id,
        )
        if not _is_admin(user):
            team_ids = select(TeamMembership.team_id).where(
                TeamMembership.tenant_id == user.tenant_id,
                TeamMembership.user_id == user.id,
            )
            query = (
                query.join(TeamMembership, TeamMembership.user_id == User.id)
                .where(
                    TeamMembership.tenant_id == user.tenant_id,
                    TeamMembership.team_id.in_(team_ids),
                )
                .distinct()
            )
        return list(db.scalars(query.order_by(User.display_name)))

    @app.post("/api/v1/chat/conversations", response_model=ConversationRead, status_code=201)
    def create_conversation(
        payload: ConversationCreate,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        if user.id in payload.member_user_ids:
            raise HTTPException(
                status_code=422, detail="شناسه خود کاربر را در فهرست اعضا وارد نکنید"
            )
        target_ids = set(payload.member_user_ids)
        target_ids.add(user.id)
        users = list(
            db.scalars(
                select(User).where(
                    User.id.in_(target_ids),
                    User.tenant_id == user.tenant_id,
                    User.status == "active",
                )
            )
        )
        if len(users) != len(target_ids):
            raise HTTPException(status_code=404, detail="یک یا چند عضو فعال در سازمان پیدا نشد")
        if not _is_admin(user):
            user_team_ids = set(
                db.scalars(
                    select(TeamMembership.team_id)
                    .join(Team, Team.id == TeamMembership.team_id)
                    .where(
                        TeamMembership.user_id == user.id,
                        TeamMembership.tenant_id == user.tenant_id,
                        Team.status == "active",
                    )
                )
            )
            if not user_team_ids:
                raise HTTPException(status_code=403, detail="برای ساخت گفت‌وگو عضویت تیم لازم است")
            shared_team_count = db.scalar(
                select(func.count(func.distinct(TeamMembership.user_id)))
                .join(Team, Team.id == TeamMembership.team_id)
                .where(
                    TeamMembership.user_id.in_(target_ids),
                    TeamMembership.team_id.in_(user_team_ids),
                    TeamMembership.tenant_id == user.tenant_id,
                    Team.status == "active",
                )
            )
            if shared_team_count != len(target_ids):
                raise HTTPException(status_code=403, detail="اعضای گفت‌وگو باید هم‌تیمی شما باشند")
        if payload.kind == "direct":
            candidates = db.scalars(
                select(Conversation)
                .join(ConversationMember, ConversationMember.conversation_id == Conversation.id)
                .where(
                    Conversation.tenant_id == user.tenant_id,
                    Conversation.kind == "direct",
                    Conversation.status == "active",
                    ConversationMember.user_id == user.id,
                )
            ).unique()
            for candidate in candidates:
                existing_ids = set(
                    db.scalars(
                        select(ConversationMember.user_id).where(
                            ConversationMember.conversation_id == candidate.id
                        )
                    )
                )
                if existing_ids == target_ids:
                    members = sorted(users, key=lambda member: member.display_name)
                    return {
                        "key": str(candidate.id),
                        "kind": candidate.kind,
                        "title": None,
                        "member_user_ids": [member.id for member in members],
                        "member_names": [member.display_name for member in members],
                        "updated_at": None,
                    }
        conversation = Conversation(
            tenant_id=user.tenant_id,
            kind=payload.kind,
            title=payload.title.strip() if payload.title and payload.title.strip() else None,
            created_by_user_id=user.id,
        )
        db.add(conversation)
        db.flush()
        for target_id in target_ids:
            db.add(
                ConversationMember(
                    tenant_id=user.tenant_id,
                    conversation_id=conversation.id,
                    user_id=target_id,
                )
            )
        audit(
            db,
            user,
            "chat.conversation.create",
            "conversation",
            conversation.id,
            {"kind": payload.kind, "member_count": len(target_ids)},
        )
        db.commit()
        members = sorted(users, key=lambda member: member.display_name)
        return {
            "key": str(conversation.id),
            "kind": conversation.kind,
            "title": conversation.title,
            "member_user_ids": [member.id for member in members],
            "member_names": [member.display_name for member in members],
            "updated_at": None,
        }

    @app.get(
        "/api/v1/chat/conversations/{conversation_key}/messages", response_model=list[MessageRead]
    )
    def list_messages(
        conversation_key: str,
        after_id: int = Query(default=0, ge=0),
        limit: int = Query(default=100, ge=1, le=200),
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        conversation, channel, member_ids = _conversation_for_key(db, user, conversation_key)
        scope_filter = (
            Message.channel_id == channel.id
            if channel is not None
            else Message.conversation_id == conversation.id
        )
        messages = list(
            db.scalars(
                select(Message)
                .where(
                    Message.tenant_id == user.tenant_id,
                    scope_filter,
                    Message.id > after_id,
                    (Message.expires_at.is_(None)) | (Message.expires_at > _now()),
                )
                .order_by(Message.id)
                .limit(limit)
            )
        )
        for message in messages:
            if message.sender_user_id != user.id:
                receipt = db.scalar(
                    select(MessageReceipt).where(
                        MessageReceipt.message_id == message.id,
                        MessageReceipt.user_id == user.id,
                    )
                )
                if receipt is None and user.id in member_ids:
                    receipt = MessageReceipt(
                        tenant_id=user.tenant_id,
                        message_id=message.id,
                        user_id=user.id,
                        delivered_at=_now(),
                    )
                    db.add(receipt)
                elif receipt is not None and receipt.delivered_at is None:
                    receipt.delivered_at = _now()
        db.commit()
        return [_message_payload(db, message) for message in messages]

    @app.post("/api/v1/chat/conversations/{conversation_key}/messages", response_model=MessageRead)
    def send_text_message(
        conversation_key: str,
        payload: MessageCreate,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        conversation, channel, member_ids = _conversation_for_key(db, user, conversation_key)
        existing = db.scalar(
            select(Message).where(
                Message.tenant_id == user.tenant_id,
                Message.sender_user_id == user.id,
                Message.client_message_id == str(payload.client_message_id),
            )
        )
        if existing is not None:
            expected_conversation = conversation.id if conversation else None
            expected_channel = channel.id if channel else None
            if (
                existing.kind != "text"
                or existing.conversation_id != expected_conversation
                or existing.channel_id != expected_channel
            ):
                raise HTTPException(
                    status_code=409, detail="شناسه پیام قبلاً برای محتوای دیگری استفاده شده است"
                )
            return _message_payload(db, existing)
        message = Message(
            tenant_id=user.tenant_id,
            conversation_id=conversation.id if conversation else None,
            channel_id=channel.id if channel else None,
            sender_user_id=user.id,
            client_message_id=str(payload.client_message_id),
            kind="text",
            body=payload.body,
        )
        db.add(message)
        db.flush()
        for member_id in set(member_ids) - {user.id}:
            db.add(
                MessageReceipt(tenant_id=user.tenant_id, message_id=message.id, user_id=member_id)
            )
        audit(db, user, "chat.message.send", "message", message.id, {"kind": "text"})
        db.commit()
        db.refresh(message)
        return _message_payload(db, message)

    @app.post("/api/v1/chat/conversations/{conversation_key}/voice", response_model=MessageRead)
    async def send_voice_message(
        conversation_key: str,
        client_message_id: UUID = Form(...),
        duration_seconds: int = Form(..., ge=1, le=VOICE_MAX_SECONDS),
        upload: UploadFile = File(...),
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        conversation, channel, member_ids = _conversation_for_key(db, user, conversation_key)
        existing = db.scalar(
            select(Message).where(
                Message.tenant_id == user.tenant_id,
                Message.sender_user_id == user.id,
                Message.client_message_id == str(client_message_id),
            )
        )
        if existing is not None:
            expected_conversation = conversation.id if conversation else None
            expected_channel = channel.id if channel else None
            if (
                existing.kind != "voice"
                or existing.conversation_id != expected_conversation
                or existing.channel_id != expected_channel
            ):
                raise HTTPException(
                    status_code=409, detail="شناسه پیام قبلاً برای محتوای دیگری استفاده شده است"
                )
            return _message_payload(db, existing)
        mime_type = (upload.content_type or "").split(";")[0].strip().lower()
        if mime_type not in VOICE_MIME_TYPES:
            raise HTTPException(status_code=415, detail="قالب صوتی پشتیبانی نمی‌شود")
        data = await upload.read(VOICE_MAX_BYTES + 1)
        if not data or len(data) > VOICE_MAX_BYTES:
            raise HTTPException(
                status_code=413, detail="حجم پیام صوتی باید کمتر از ۱۰ مگابایت باشد"
            )
        storage_key = f"{uuid4().hex}{VOICE_MIME_TYPES[mime_type]}"
        root = _media_root()
        temporary = root / f".{storage_key}.part"
        destination = root / storage_key
        temporary.write_bytes(data)
        os.replace(temporary, destination)
        message = Message(
            tenant_id=user.tenant_id,
            conversation_id=conversation.id if conversation else None,
            channel_id=channel.id if channel else None,
            sender_user_id=user.id,
            client_message_id=str(client_message_id),
            kind="voice",
            voice_storage_key=storage_key,
            voice_mime_type=mime_type,
            voice_size_bytes=len(data),
            voice_duration_seconds=duration_seconds,
            expires_at=_now() + timedelta(days=VOICE_RETENTION_DAYS),
        )
        db.add(message)
        try:
            db.flush()
            for member_id in set(member_ids) - {user.id}:
                db.add(
                    MessageReceipt(
                        tenant_id=user.tenant_id, message_id=message.id, user_id=member_id
                    )
                )
            audit(
                db,
                user,
                "chat.message.send",
                "message",
                message.id,
                {"kind": "voice", "size_bytes": len(data), "retention_days": VOICE_RETENTION_DAYS},
            )
            db.commit()
            db.refresh(message)
        except Exception:
            db.rollback()
            destination.unlink(missing_ok=True)
            raise
        return _message_payload(db, message)

    @app.get("/api/v1/chat/messages/{message_id}/voice")
    def download_voice_message(
        message_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        message = db.scalar(
            select(Message).where(Message.id == message_id, Message.tenant_id == user.tenant_id)
        )
        if message is None or message.kind != "voice":
            raise HTTPException(status_code=404, detail="پیام صوتی یافت نشد")
        if message.conversation_id is not None:
            _, _, member_ids = _conversation_for_key(db, user, str(message.conversation_id))
        else:
            _, _, member_ids = _conversation_for_key(db, user, f"channel-{message.channel_id}")
        if user.id not in member_ids:
            raise HTTPException(status_code=404, detail="پیام صوتی یافت نشد")
        if message.expires_at is not None and _as_utc(message.expires_at) <= _now():
            raise HTTPException(status_code=410, detail="مهلت نگهداری پیام صوتی پایان یافته است")
        if not message.voice_storage_key:
            raise HTTPException(status_code=410, detail="فایل پیام صوتی حذف شده است")
        path = (_media_root() / message.voice_storage_key).resolve()
        if path.parent != _media_root():
            raise HTTPException(status_code=404, detail="فایل پیام صوتی یافت نشد")
        if not path.is_file():
            raise HTTPException(status_code=410, detail="فایل پیام صوتی در دسترس نیست")
        return FileResponse(
            path,
            media_type=message.voice_mime_type or "application/octet-stream",
            headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
        )

    @app.post("/api/v1/chat/messages/{message_id}/read", status_code=204)
    def mark_message_read(
        message_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        message = db.scalar(
            select(Message).where(Message.id == message_id, Message.tenant_id == user.tenant_id)
        )
        if message is None:
            raise HTTPException(status_code=404, detail="پیام یافت نشد")
        if message.conversation_id is not None:
            _, _, member_ids = _conversation_for_key(db, user, str(message.conversation_id))
        else:
            _, _, member_ids = _conversation_for_key(db, user, f"channel-{message.channel_id}")
        if user.id not in member_ids:
            raise HTTPException(status_code=404, detail="پیام یافت نشد")
        receipt = db.scalar(
            select(MessageReceipt).where(
                MessageReceipt.message_id == message.id,
                MessageReceipt.user_id == user.id,
            )
        )
        if receipt is None:
            receipt = MessageReceipt(
                tenant_id=user.tenant_id,
                message_id=message.id,
                user_id=user.id,
                delivered_at=_now(),
                read_at=_now(),
            )
            db.add(receipt)
        elif receipt.read_at is None:
            receipt.read_at = _now()
            if receipt.delivered_at is None:
                receipt.delivered_at = receipt.read_at
        db.commit()

    @app.get("/api/v1/chat/health")
    def chat_health():
        return {
            "status": "ok",
            "voice_retention_days": VOICE_RETENTION_DAYS,
            "voice_max_seconds": VOICE_MAX_SECONDS,
            "voice_max_bytes": VOICE_MAX_BYTES,
        }


def purge_expired_voice_messages(db: Session, media_root: str | Path | None = None) -> int:
    """Delete expired audio blobs but retain the message tombstone/metadata."""
    root = Path(media_root or os.getenv("CHAT_MEDIA_DIR", "./private_media")).resolve()
    now = _now()
    rows = list(
        db.scalars(
            select(Message).where(
                Message.kind == "voice",
                Message.expires_at.is_not(None),
                Message.expires_at <= now,
                Message.voice_storage_key.is_not(None),
            )
        )
    )
    for message in rows:
        key = message.voice_storage_key
        if key and Path(key).name == key:
            (root / key).unlink(missing_ok=True)
        message.voice_storage_key = None
    db.commit()
    return len(rows)
