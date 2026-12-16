from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Callable
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException, Request
from livekit import api as livekit_api
from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import CallParticipant, CallSession, Role, Team, TeamMembership, User
from .schemas import CallCreate, CallFloorRead, CallJoinTokenRead, CallRead

JOIN_TOKEN_TTL = timedelta(minutes=5)
PTT_FLOOR_TTL = timedelta(seconds=10)


def _utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    return (
        value.replace(tzinfo=timezone.utc)
        if value.tzinfo is None
        else value.astimezone(timezone.utc)
    )


def _settings(request: Request) -> tuple[str, str, str]:
    url = request.app.state.livekit_url
    key = request.app.state.livekit_api_key
    secret = request.app.state.livekit_api_secret
    if not url or not key or not secret:
        raise HTTPException(status_code=503, detail="سرویس تماس صوتی هنوز پیکربندی نشده است")
    if not url.startswith("wss://"):
        raise HTTPException(status_code=503, detail="نشانی سرور تماس باید از نوع امن wss باشد")
    return url, key, secret


def _api_url(server_url: str) -> str:
    if server_url.startswith("wss://"):
        return "https://" + server_url.removeprefix("wss://")
    return "http://" + server_url.removeprefix("ws://")


def _call_read(db: Session, call: CallSession) -> dict:
    participant_rows = db.execute(
        select(CallParticipant, User.display_name)
        .join(User, User.id == CallParticipant.user_id)
        .where(
            CallParticipant.tenant_id == call.tenant_id,
            CallParticipant.call_session_id == call.id,
        )
        .order_by(CallParticipant.user_id)
    ).all()
    return {
        "id": call.id,
        "team_id": call.team_id,
        "kind": call.kind,
        "mode": call.mode,
        "status": call.status,
        "created_by_user_id": call.created_by_user_id,
        "created_at": _utc(call.created_at),
        "started_at": _utc(call.started_at),
        "ended_at": _utc(call.ended_at),
        "floor_holder_user_id": call.floor_holder_user_id,
        "floor_lease_until": _utc(call.floor_lease_until),
        "participants": [
            {
                "user_id": participant.user_id,
                "display_name": display_name,
                "state": participant.state,
            }
            for participant, display_name in participant_rows
        ],
    }


def _member_of_team(db: Session, user_id: int, tenant_id: int, team_id: int) -> bool:
    return (
        db.scalar(
            select(TeamMembership.id)
            .join(Team, Team.id == TeamMembership.team_id)
            .where(
                TeamMembership.tenant_id == tenant_id,
                TeamMembership.user_id == user_id,
                TeamMembership.team_id == team_id,
                Team.status == "active",
            )
        )
        is not None
    )


def _load_participant_call(
    db: Session, call_id: int, user: User, *, lock: bool = False
) -> tuple[CallSession, CallParticipant]:
    query = (
        select(CallSession, CallParticipant)
        .join(CallParticipant, CallParticipant.call_session_id == CallSession.id)
        .where(
            CallSession.id == call_id,
            CallSession.tenant_id == user.tenant_id,
            CallParticipant.tenant_id == user.tenant_id,
            CallParticipant.user_id == user.id,
        )
    )
    if lock:
        query = query.with_for_update(of=CallSession)
    row = db.execute(query).first()
    if row is None:
        raise HTTPException(status_code=404, detail="تماس یا عضویت مجاز یافت نشد")
    call, participant = row
    if not _member_of_team(db, user.id, user.tenant_id, call.team_id):
        raise HTTPException(status_code=403, detail="عضویت تیم پایان یافته است")
    return call, participant


async def _set_publish_permission(
    request: Request, call: CallSession, user_id: int, can_publish: bool
) -> None:
    custom_updater = getattr(request.app.state, "livekit_permission_updater", None)
    if custom_updater is not None:
        await custom_updater(call.room_name, str(user_id), can_publish)
        return
    url, key, secret = _settings(request)
    async with livekit_api.LiveKitAPI(_api_url(url), key, secret) as lk:
        await lk.room.update_participant(
            livekit_api.UpdateParticipantRequest(
                room=call.room_name,
                identity=str(user_id),
                permission=livekit_api.ParticipantPermission(
                    can_subscribe=True,
                    can_publish=can_publish,
                    can_publish_data=False,
                ),
            )
        )


async def _remove_media_participant(request: Request, call: CallSession, user_id: int) -> None:
    custom_remover = getattr(request.app.state, "livekit_participant_remover", None)
    if custom_remover is not None:
        await custom_remover(call.room_name, str(user_id))
        return
    url, key, secret = _settings(request)
    async with livekit_api.LiveKitAPI(_api_url(url), key, secret) as lk:
        await lk.room.remove_participant(
            livekit_api.RoomParticipantIdentity(room=call.room_name, identity=str(user_id))
        )


def register_call_routes(
    app: FastAPI,
    get_db: Callable,
    current_user: Callable,
    audit: Callable,
) -> None:
    @app.post("/api/v1/calls", response_model=CallRead, status_code=201)
    def create_call(
        payload: CallCreate,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        if user.role == Role.VIEWER.value:
            raise HTTPException(status_code=403, detail="نقش فقط‌خواندنی اجازه شروع تماس ندارد")
        if not _member_of_team(db, user.id, user.tenant_id, payload.team_id):
            raise HTTPException(status_code=404, detail="تیم یا عضویت مجاز یافت نشد")
        invited_ids = set(payload.participant_user_ids)
        if user.id in invited_ids:
            raise HTTPException(
                status_code=422, detail="شناسهٔ آغازگر را در فهرست دعوت‌شدگان نیاورید"
            )
        eligible = set(
            db.scalars(
                select(User.id)
                .join(TeamMembership, TeamMembership.user_id == User.id)
                .join(Team, Team.id == TeamMembership.team_id)
                .where(
                    User.id.in_(invited_ids),
                    User.tenant_id == user.tenant_id,
                    User.status == "active",
                    User.role != Role.VIEWER.value,
                    TeamMembership.tenant_id == user.tenant_id,
                    TeamMembership.team_id == payload.team_id,
                    Team.status == "active",
                )
            ).all()
        )
        if eligible != invited_ids:
            raise HTTPException(
                status_code=404, detail="یک یا چند شرکت‌کننده عضو فعال همین تیم نیستند"
            )
        call = CallSession(
            tenant_id=user.tenant_id,
            team_id=payload.team_id,
            room_name=f"rasad-{user.tenant_id}-{uuid4().hex}",
            kind="direct" if len(invited_ids) == 1 else "group",
            mode=payload.mode,
            status="ringing",
            created_by_user_id=user.id,
        )
        db.add(call)
        db.flush()
        db.add_all(
            [
                CallParticipant(
                    tenant_id=user.tenant_id, call_session_id=call.id, user_id=participant_id
                )
                for participant_id in [user.id, *sorted(invited_ids)]
            ]
        )
        audit(
            db,
            user,
            "call.create",
            "call",
            call.id,
            {
                "team_id": call.team_id,
                "kind": call.kind,
                "mode": call.mode,
                "participant_count": len(invited_ids) + 1,
            },
        )
        db.commit()
        db.refresh(call)
        return _call_read(db, call)

    @app.get("/api/v1/calls/invitations", response_model=list[CallRead])
    def list_call_invitations(
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        if user.role == Role.VIEWER.value:
            return []
        calls = (
            db.scalars(
                select(CallSession)
                .join(CallParticipant, CallParticipant.call_session_id == CallSession.id)
                .where(
                    CallSession.tenant_id == user.tenant_id,
                    CallSession.status.in_(("ringing", "active")),
                    CallParticipant.tenant_id == user.tenant_id,
                    CallParticipant.user_id == user.id,
                    CallParticipant.state == "invited",
                )
                .order_by(CallSession.created_at.desc())
                .limit(100)
            )
            .unique()
            .all()
        )
        return [_call_read(db, call) for call in calls]

    @app.post("/api/v1/calls/{call_id}/join-token", response_model=CallJoinTokenRead)
    async def join_call(
        call_id: int,
        request: Request,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        url, key, secret = _settings(request)
        if user.role == Role.VIEWER.value:
            raise HTTPException(status_code=403, detail="نقش فقط‌خواندنی اجازه پیوستن به تماس ندارد")
        call, participant = _load_participant_call(db, call_id, user)
        if call.status == "ended" or participant.state == "left":
            raise HTTPException(status_code=409, detail="این تماس پایان یافته است")
        can_publish = call.mode == "duplex"
        token = (
            livekit_api.AccessToken(key, secret)
            .with_identity(str(user.id))
            .with_name(user.display_name)
            .with_ttl(JOIN_TOKEN_TTL)
            .with_grants(
                livekit_api.VideoGrants(
                    room_join=True,
                    room=call.room_name,
                    can_publish=can_publish,
                    can_subscribe=True,
                    can_publish_data=False,
                    can_publish_sources=["microphone"],
                )
            )
            .to_jwt()
        )
        now = datetime.now(timezone.utc)
        if participant.state == "invited":
            participant.state = "joined"
            participant.joined_at = now
        if call.status == "ringing":
            call.status = "active"
            call.started_at = now
        audit(db, user, "call.join", "call", call.id, {"mode": call.mode})
        db.commit()
        return {
            "call_id": call.id,
            "server_url": url,
            "participant_token": token,
            "mode": call.mode,
            "can_publish": can_publish,
            "token_expires_in_seconds": int(JOIN_TOKEN_TTL.total_seconds()),
        }

    @app.get("/api/v1/calls/{call_id}", response_model=CallRead)
    def get_call(
        call_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        call, _ = _load_participant_call(db, call_id, user)
        return _call_read(db, call)

    @app.post("/api/v1/calls/{call_id}/floor/request", response_model=CallFloorRead)
    async def request_ptt_floor(
        call_id: int,
        request: Request,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        _settings(request)
        call, participant = _load_participant_call(db, call_id, user, lock=True)
        if call.mode != "ptt" or call.status != "active":
            raise HTTPException(status_code=409, detail="این تماس پذیرای درخواست نوبت PTT نیست")
        if participant.state != "joined":
            raise HTTPException(
                status_code=403, detail="برای درخواست نوبت باید ابتدا وارد تماس شوید"
            )
        now = datetime.now(timezone.utc)
        lease_until = _utc(call.floor_lease_until)
        previous_holder = call.floor_holder_user_id
        if lease_until is not None and lease_until > now and previous_holder != user.id:
            raise HTTPException(status_code=409, detail="نوبت صحبت در اختیار کاربر دیگری است")
        if previous_holder is not None and previous_holder != user.id:
            try:
                await _set_publish_permission(request, call, previous_holder, False)
            except Exception as exc:
                raise HTTPException(
                    status_code=503, detail="آزادسازی نوبت قبلی در سرور صوتی ناموفق بود"
                ) from exc
        call.floor_holder_user_id = user.id
        call.floor_lease_until = now + PTT_FLOOR_TTL
        db.commit()
        try:
            await _set_publish_permission(request, call, user.id, True)
        except Exception as exc:
            call.floor_holder_user_id = None
            call.floor_lease_until = None
            db.commit()
            raise HTTPException(
                status_code=503, detail="اعطای مجوز صحبت در سرور صوتی ناموفق بود"
            ) from exc
        db.refresh(call)
        if (
            call.floor_holder_user_id != user.id
            or _utc(call.floor_lease_until) is None
            or _utc(call.floor_lease_until) <= datetime.now(timezone.utc)
        ):
            try:
                await _set_publish_permission(request, call, user.id, False)
            except Exception as exc:
                raise HTTPException(
                    status_code=503, detail="تأیید مجوز نوبت در سرور صوتی ناموفق بود"
                ) from exc
            raise HTTPException(status_code=409, detail="مدت نوبت صحبت پایان یافته است")
        audit(
            db,
            user,
            "call.ptt.floor.grant",
            "call",
            call.id,
            {"lease_seconds": int(PTT_FLOOR_TTL.total_seconds())},
        )
        db.commit()
        return {
            "call_id": call.id,
            "holder_user_id": user.id,
            "lease_expires_at": _utc(call.floor_lease_until),
        }

    @app.post("/api/v1/calls/{call_id}/floor/release", response_model=CallFloorRead)
    async def release_ptt_floor(
        call_id: int,
        request: Request,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        call, participant = _load_participant_call(db, call_id, user, lock=True)
        if call.mode != "ptt":
            raise HTTPException(status_code=409, detail="این تماس حالت فشار برای صحبت ندارد")
        if participant.state != "joined" or call.floor_holder_user_id != user.id:
            raise HTTPException(status_code=409, detail="نوبت صحبت در اختیار شما نیست")
        try:
            await _set_publish_permission(request, call, user.id, False)
        except Exception as exc:
            raise HTTPException(
                status_code=503, detail="لغو مجوز صحبت در سرور صوتی ناموفق بود"
            ) from exc
        call.floor_holder_user_id = None
        call.floor_lease_until = None
        audit(db, user, "call.ptt.floor.release", "call", call.id)
        db.commit()
        return {"call_id": call.id, "holder_user_id": None, "lease_expires_at": None}

    @app.post("/api/v1/calls/{call_id}/leave", response_model=CallRead)
    async def leave_call(
        call_id: int,
        request: Request,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        call, participant = _load_participant_call(db, call_id, user)
        if participant.state in ("joined", "invited"):
            if participant.state == "joined":
                try:
                    await _remove_media_participant(request, call, user.id)
                except Exception as exc:
                    raise HTTPException(
                        status_code=503,
                        detail="خروج امن از اتاق صوتی ناموفق بود؛ صدای محلی را خاموش کنید و دوباره تلاش کنید",
                    ) from exc
            participant.state = "left"
            participant.left_at = datetime.now(timezone.utc)
            if call.floor_holder_user_id == user.id:
                call.floor_holder_user_id = None
                call.floor_lease_until = None
            remaining = db.scalar(
                select(CallParticipant.id).where(
                    CallParticipant.call_session_id == call.id,
                    CallParticipant.state.in_(("invited", "joined")),
                    CallParticipant.user_id != user.id,
                )
            )
            if user.id == call.created_by_user_id or remaining is None:
                call.status = "ended"
                call.ended_at = datetime.now(timezone.utc)
            audit(
                db, user, "call.leave" if participant.joined_at else "call.decline", "call", call.id
            )
            db.commit()
            db.refresh(call)
        return _call_read(db, call)
