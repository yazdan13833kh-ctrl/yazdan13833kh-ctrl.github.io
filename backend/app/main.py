from __future__ import annotations

import json
import os
from collections.abc import Generator
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import Engine, create_engine, select
from sqlalchemy.pool import StaticPool
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from .models import (
    AuditLog, Base, Channel, ChannelMembership, Organization, RefreshSession, Role, Team,
    TeamMembership, User, Zone,
)
from .schemas import (
    AuditRead, ChannelCreate, ChannelRead, LoginRequest, LogoutRequest, RefreshRequest,
    TeamCreate, TeamRead, TokenResponse, UserCreate, UserRead, ZoneCreate, ZoneRead,
)
from .security import (
    create_access_token, decode_access_token, digest_refresh_token,
    hash_password, new_refresh_token, verify_password,
)

bearer = HTTPBearer(auto_error=False)


def _engine(url: str) -> Engine:
    kwargs = {"connect_args": {"check_same_thread": False}} if url.startswith("sqlite") else {}
    if url in ("sqlite://", "sqlite:///:memory:"):
        kwargs["poolclass"] = StaticPool
    engine = create_engine(url, pool_pre_ping=True, **kwargs)
    if url.startswith("sqlite"):
        from sqlalchemy import event

        @event.listens_for(engine, "connect")
        def enable_sqlite_foreign_keys(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()
    return engine


def create_app(*, database_url: str | None = None, jwt_secret: str | None = None,
               jwt_issuer: str | None = None, access_token_minutes: int | None = None,
               refresh_token_days: int | None = None, create_schema: bool = False) -> FastAPI:
    secret = jwt_secret or os.getenv("JWT_SECRET")
    if not secret or len(secret.encode("utf-8")) < 32:
        raise RuntimeError("JWT_SECRET must be configured with at least 32 bytes")
    issuer = jwt_issuer or os.getenv("JWT_ISSUER", "team-rasad-api")
    token_minutes = access_token_minutes or int(os.getenv("ACCESS_TOKEN_MINUTES", "15"))
    refresh_days = refresh_token_days or int(os.getenv("REFRESH_TOKEN_DAYS", "30"))
    db_url = database_url or os.getenv("DATABASE_URL", "sqlite:///./team_rasad.db")
    engine = _engine(db_url)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    if create_schema:
        Base.metadata.create_all(engine)

    app = FastAPI(title="Team Rasad API", version="0.1.0")
    app.state.engine = engine
    app.state.session_factory = factory
    app.state.jwt_secret = secret
    app.state.jwt_issuer = issuer
    app.state.access_token_minutes = token_minutes
    app.state.refresh_token_days = refresh_days

    def get_db(request: Request) -> Generator[Session, None, None]:
        db = request.app.state.session_factory()
        try:
            yield db
        finally:
            db.close()

    def current_user(
        request: Request,
        credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
        db: Session = Depends(get_db),
    ) -> User:
        if credentials is None:
            raise HTTPException(status_code=401, detail="احراز هویت لازم است", headers={"WWW-Authenticate": "Bearer"})
        try:
            claims = decode_access_token(credentials.credentials,
                                         secret=request.app.state.jwt_secret,
                                         issuer=request.app.state.jwt_issuer)
            if claims.get("type") != "access":
                raise ValueError("invalid token type")
            user_id = int(claims["sub"])
            tenant_id = int(claims["tid"])
        except Exception:
            raise HTTPException(status_code=401, detail="توکن نامعتبر یا منقضی است", headers={"WWW-Authenticate": "Bearer"})
        user = db.scalar(select(User).join(Organization, Organization.id == User.tenant_id).where(
            User.id == user_id, User.tenant_id == tenant_id, User.status == "active",
            Organization.status == "active"))
        if user is None:
            raise HTTPException(status_code=401, detail="کاربر فعال نیست", headers={"WWW-Authenticate": "Bearer"})
        return user

    def require_admin(user: User = Depends(current_user)) -> User:
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            raise HTTPException(status_code=403, detail="این عملیات نیازمند مجوز مدیر سازمان است")
        return user

    def audit(db: Session, user: User, action: str, resource_type: str,
              resource_id: int | str | None = None, details: dict | None = None) -> None:
        db.add(AuditLog(tenant_id=user.tenant_id, actor_user_id=user.id,
                        action=action, resource_type=resource_type,
                        resource_id=str(resource_id) if resource_id is not None else None,
                        details=json.dumps(details, ensure_ascii=False) if details else None))

    app.state.get_db = get_db
    app.state.current_user = current_user
    app.state.require_admin = require_admin
    app.state.audit = audit

    @app.get("/health")
    def health():
        return {"status": "ok"}

    def issue_tokens(user: User, request: Request, db: Session, family_id: str | None = None) -> TokenResponse:
        now = datetime.now(timezone.utc)
        refresh_token = new_refresh_token()
        db.add(RefreshSession(
            tenant_id=user.tenant_id,
            user_id=user.id,
            family_id=family_id or str(uuid4()),
            token_hash=digest_refresh_token(refresh_token),
            expires_at=now + timedelta(days=request.app.state.refresh_token_days),
        ))
        access_token = create_access_token(
            user_id=user.id, tenant_id=user.tenant_id,
            secret=request.app.state.jwt_secret,
            issuer=request.app.state.jwt_issuer,
            minutes=request.app.state.access_token_minutes,
        )
        return TokenResponse(access_token=access_token, refresh_token=refresh_token,
                             expires_in=request.app.state.access_token_minutes * 60)

    @app.post("/api/v1/auth/login", response_model=TokenResponse)
    def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
        org = db.scalar(select(Organization).where(Organization.code == payload.organization_code,
                                                   Organization.status == "active"))
        user = None if org is None else db.scalar(select(User).where(
            User.tenant_id == org.id, User.login == payload.login.strip().casefold()))
        if user is None or user.status != "active" or not verify_password(payload.password, user.password_hash):
            raise HTTPException(status_code=401, detail="نام سازمان، نام کاربری یا رمز عبور نادرست است")
        response = issue_tokens(user, request, db)
        db.commit()
        return response

    @app.post("/api/v1/auth/refresh", response_model=TokenResponse)
    def refresh(payload: RefreshRequest, request: Request, db: Session = Depends(get_db)):
        token_hash = digest_refresh_token(payload.refresh_token)
        session = db.scalar(select(RefreshSession).where(
            RefreshSession.token_hash == token_hash).with_for_update())
        if session is None:
            raise HTTPException(status_code=401, detail="توکن Refresh معتبر نیست")
        now = datetime.now(timezone.utc)
        expiry = session.expires_at
        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)
        if session.revoked_at is not None:
            db.query(RefreshSession).filter(
                RefreshSession.family_id == session.family_id,
                RefreshSession.revoked_at.is_(None),
            ).update({RefreshSession.revoked_at: now}, synchronize_session=False)
            db.commit()
            raise HTTPException(status_code=401, detail="استفاده مجدد از Refresh Token شناسایی شد؛ ورود دوباره لازم است")
        if expiry <= now:
            session.revoked_at = now
            db.commit()
            raise HTTPException(status_code=401, detail="توکن Refresh منقضی شده است")
        user = db.scalar(select(User).join(Organization, Organization.id == User.tenant_id).where(
            User.id == session.user_id, User.tenant_id == session.tenant_id,
            User.status == "active", Organization.status == "active"))
        if user is None:
            session.revoked_at = now
            db.commit()
            raise HTTPException(status_code=401, detail="کاربر فعال نیست")
        family_id = session.family_id
        session.revoked_at = now
        response = issue_tokens(user, request, db, family_id=family_id)
        db.commit()
        return response

    @app.post("/api/v1/auth/logout", status_code=204)
    def logout(payload: LogoutRequest, user: User = Depends(current_user), db: Session = Depends(get_db)):
        session = db.scalar(select(RefreshSession).where(
            RefreshSession.token_hash == digest_refresh_token(payload.refresh_token),
            RefreshSession.user_id == user.id, RefreshSession.tenant_id == user.tenant_id,
            RefreshSession.revoked_at.is_(None),
        ))
        if session is not None:
            session.revoked_at = datetime.now(timezone.utc)
            audit(db, user, "auth.logout", "refresh_session", session.id)
            db.commit()
        return Response(status_code=204)

    @app.get("/api/v1/me", response_model=UserRead)
    def me(user: User = Depends(current_user)):
        return user

    @app.get("/api/v1/users", response_model=list[UserRead])
    def list_users(user: User = Depends(require_admin), db: Session = Depends(get_db)):
        return list(db.scalars(select(User).where(User.tenant_id == user.tenant_id).order_by(User.id)))

    @app.post("/api/v1/users", response_model=UserRead, status_code=201)
    def create_user(payload: UserCreate, user: User = Depends(require_admin), db: Session = Depends(get_db)):
        allowed_roles = {Role.ADMIN.value, Role.TEAM_LEAD.value, Role.OPERATOR.value, Role.VIEWER.value}
        if payload.role not in allowed_roles:
            raise HTTPException(status_code=422, detail="نقش درخواستی قابل تخصیص نیست")
        if user.role != Role.OWNER.value and payload.role == Role.ADMIN.value:
            raise HTTPException(status_code=403, detail="فقط مالک سازمان می‌تواند مدیر سازمان ایجاد کند")
        created = User(tenant_id=user.tenant_id, login=payload.login,
                       display_name=payload.display_name.strip(),
                       password_hash=hash_password(payload.password), role=payload.role)
        db.add(created)
        try:
            db.flush()
            audit(db, user, "user.create", "user", created.id, {"role": created.role})
            db.commit()
            db.refresh(created)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="این نام کاربری در سازمان موجود است")
        return created

    @app.post("/api/v1/teams", response_model=TeamRead, status_code=201)
    def create_team(payload: TeamCreate, user: User = Depends(require_admin), db: Session = Depends(get_db)):
        row = Team(tenant_id=user.tenant_id, name=payload.name.strip())
        db.add(row)
        try:
            db.flush()
            audit(db, user, "team.create", "team", row.id)
            db.commit()
            db.refresh(row)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="تیمی با این نام موجود است")
        return row

    @app.get("/api/v1/teams", response_model=list[TeamRead])
    def list_teams(user: User = Depends(current_user), db: Session = Depends(get_db)):
        query = select(Team).where(Team.tenant_id == user.tenant_id)
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            query = query.join(TeamMembership, TeamMembership.team_id == Team.id).where(
                TeamMembership.user_id == user.id, TeamMembership.tenant_id == user.tenant_id)
        return list(db.scalars(query.order_by(Team.id)).unique())

    @app.post("/api/v1/teams/{team_id}/members", status_code=204)
    def add_team_member(team_id: int, target_user_id: int, team_role: str = "operator",
                        user: User = Depends(require_admin), db: Session = Depends(get_db)):
        team = db.scalar(select(Team).where(Team.id == team_id, Team.tenant_id == user.tenant_id))
        target = db.scalar(select(User).where(User.id == target_user_id, User.tenant_id == user.tenant_id))
        if team is None or target is None:
            raise HTTPException(status_code=404, detail="تیم یا کاربر در این سازمان یافت نشد")
        if team_role not in (Role.TEAM_LEAD.value, Role.OPERATOR.value, Role.VIEWER.value):
            raise HTTPException(status_code=422, detail="نقش تیمی نامعتبر است")
        db.add(TeamMembership(tenant_id=user.tenant_id, team_id=team.id,
                              user_id=target.id, team_role=team_role))
        try:
            audit(db, user, "team.member.add", "team", team.id, {"user_id": target.id, "role": team_role})
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="کاربر از قبل عضو این تیم است")

    @app.post("/api/v1/zones", response_model=ZoneRead, status_code=201)
    def create_zone(payload: ZoneCreate, user: User = Depends(require_admin), db: Session = Depends(get_db)):
        row = Zone(tenant_id=user.tenant_id, name=payload.name.strip())
        db.add(row)
        try:
            db.flush()
            audit(db, user, "zone.create", "zone", row.id)
            db.commit()
            db.refresh(row)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="زونی با این نام موجود است")
        return row

    @app.get("/api/v1/zones", response_model=list[ZoneRead])
    def list_zones(user: User = Depends(current_user), db: Session = Depends(get_db)):
        query = select(Zone).where(Zone.tenant_id == user.tenant_id)
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            query = query.join(Channel, Channel.zone_id == Zone.id).where(
                Channel.tenant_id == user.tenant_id,
                (Channel.team_id.in_(select(TeamMembership.team_id).where(
                    TeamMembership.user_id == user.id, TeamMembership.tenant_id == user.tenant_id)) |
                 Channel.id.in_(select(ChannelMembership.channel_id).where(
                    ChannelMembership.user_id == user.id, ChannelMembership.tenant_id == user.tenant_id))))
        return list(db.scalars(query.order_by(Zone.id)).unique())

    @app.post("/api/v1/channels", response_model=ChannelRead, status_code=201)
    def create_channel(payload: ChannelCreate, user: User = Depends(require_admin), db: Session = Depends(get_db)):
        zone = db.scalar(select(Zone).where(Zone.id == payload.zone_id, Zone.tenant_id == user.tenant_id))
        team = None if payload.team_id is None else db.scalar(select(Team).where(
            Team.id == payload.team_id, Team.tenant_id == user.tenant_id))
        if zone is None or (payload.team_id is not None and team is None):
            raise HTTPException(status_code=404, detail="زون یا تیم در این سازمان یافت نشد")
        row = Channel(tenant_id=user.tenant_id, zone_id=zone.id,
                      team_id=team.id if team else None, name=payload.name.strip(),
                      channel_code=payload.channel_code.strip().upper(), priority=payload.priority)
        db.add(row)
        try:
            db.flush()
            audit(db, user, "channel.create", "channel", row.id)
            db.commit()
            db.refresh(row)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="کانالی با این نام در این زون موجود است")
        return row

    @app.get("/api/v1/channels", response_model=list[ChannelRead])
    def list_channels(user: User = Depends(current_user), db: Session = Depends(get_db)):
        query = select(Channel).where(Channel.tenant_id == user.tenant_id)
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            team_ids = select(TeamMembership.team_id).where(
                TeamMembership.user_id == user.id, TeamMembership.tenant_id == user.tenant_id)
            channel_ids = select(ChannelMembership.channel_id).where(
                ChannelMembership.user_id == user.id, ChannelMembership.tenant_id == user.tenant_id)
            query = query.where((Channel.team_id.in_(team_ids)) | (Channel.id.in_(channel_ids)))
        return list(db.scalars(query.order_by(Channel.id)).unique())

    @app.post("/api/v1/channels/{channel_id}/members", status_code=204)
    def add_channel_member(channel_id: int, target_user_id: int,
                           user: User = Depends(require_admin), db: Session = Depends(get_db)):
        channel = db.scalar(select(Channel).where(Channel.id == channel_id, Channel.tenant_id == user.tenant_id))
        target = db.scalar(select(User).where(User.id == target_user_id, User.tenant_id == user.tenant_id))
        if channel is None or target is None:
            raise HTTPException(status_code=404, detail="کانال یا کاربر در این سازمان یافت نشد")
        db.add(ChannelMembership(tenant_id=user.tenant_id, channel_id=channel.id, user_id=target.id))
        try:
            audit(db, user, "channel.member.add", "channel", channel.id, {"user_id": target.id})
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="کاربر از قبل عضو این کانال است")

    @app.get("/api/v1/audit-logs", response_model=list[AuditRead])
    def list_audit_logs(user: User = Depends(require_admin), db: Session = Depends(get_db), limit: int = 100):
        if not 1 <= limit <= 500:
            raise HTTPException(status_code=422, detail="limit باید بین 1 و 500 باشد")
        rows = db.scalars(select(AuditLog).where(AuditLog.tenant_id == user.tenant_id)
                          .order_by(AuditLog.id.desc()).limit(limit))
        return [{"id": row.id, "tenant_id": row.tenant_id, "actor_user_id": row.actor_user_id,
                 "action": row.action, "resource_type": row.resource_type,
                 "resource_id": row.resource_id, "outcome": row.outcome,
                 "created_at": row.created_at.isoformat()} for row in rows]

    return app


app = create_app()
