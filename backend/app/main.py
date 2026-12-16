from __future__ import annotations

import ipaddress
import json
import os
from collections.abc import Generator
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import jwt
from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from sqlalchemy import Engine, create_engine, func, select, text, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from .calls import register_call_routes
from .chat import register_chat_routes
from .device_imports import register_device_import_routes
from .locations import register_location_routes
from .models import (
    AuditLog,
    Base,
    CallSession,
    Channel,
    ChannelMembership,
    Device,
    Organization,
    RefreshSession,
    Role,
    Team,
    TeamMembership,
    User,
    Zone,
)
from .schemas import (
    AdminOverviewRead,
    AuditRead,
    ChannelCreate,
    ChannelPatch,
    ChannelRead,
    DeviceCreate,
    DevicePatch,
    DeviceRead,
    LoginRequest,
    LogoutRequest,
    OrganizationPatch,
    OrganizationRead,
    RefreshRequest,
    TeamCreate,
    TeamMemberRead,
    TeamPatch,
    TeamRead,
    TokenResponse,
    UserCandidateRead,
    UserCreate,
    UserPatch,
    UserRead,
    ZoneCreate,
    ZonePatch,
    ZoneRead,
)
from .security import (
    create_access_token,
    decode_access_token,
    digest_refresh_token,
    hash_password,
    new_refresh_token,
    verify_password,
)

bearer = HTTPBearer(auto_error=False)


def _trusted_proxy_networks() -> list[ipaddress.IPv4Network | ipaddress.IPv6Network]:
    values = os.getenv("RATE_LIMIT_TRUSTED_PROXIES", "")
    networks = []
    for value in values.split(","):
        value = value.strip()
        if value:
            networks.append(ipaddress.ip_network(value, strict=False))
    return networks


def _rate_limit_key(request: Request) -> str:
    authorization = request.headers.get("authorization", "")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() == "bearer" and token:
        try:
            claims = decode_access_token(
                token,
                secret=request.app.state.jwt_secret,
                issuer=request.app.state.jwt_issuer,
            )
            if claims.get("type") == "access" and claims.get("sub") and claims.get("tid"):
                return f"user:{claims['tid']}:{claims['sub']}"
        except (jwt.InvalidTokenError, AttributeError, KeyError):
            pass
    remote = request.client.host if request.client else "unknown"
    try:
        remote_ip = ipaddress.ip_address(remote)
    except ValueError:
        return remote
    if any(remote_ip in network for network in _trusted_proxy_networks()):
        forwarded = request.headers.get("x-forwarded-for", "").split(",", 1)[0].strip()
        try:
            return str(ipaddress.ip_address(forwarded))
        except ValueError:
            pass
    return str(remote_ip)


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


def create_app(
    *,
    database_url: str | None = None,
    jwt_secret: str | None = None,
    jwt_issuer: str | None = None,
    access_token_minutes: int | None = None,
    refresh_token_days: int | None = None,
    livekit_url: str | None = None,
    livekit_api_key: str | None = None,
    livekit_api_secret: str | None = None,
    create_schema: bool = False,
) -> FastAPI:
    secret = jwt_secret or os.getenv("JWT_SECRET")
    if not secret or len(secret.encode("utf-8")) < 32:
        raise RuntimeError("JWT_SECRET must be configured with at least 32 bytes")
    issuer = jwt_issuer or os.getenv("JWT_ISSUER", "team-rasad-api")
    token_minutes = access_token_minutes or int(os.getenv("ACCESS_TOKEN_MINUTES", "15"))
    refresh_days = refresh_token_days or int(os.getenv("REFRESH_TOKEN_DAYS", "30"))
    db_url = database_url or os.getenv("DATABASE_URL", "sqlite:///./team_rasad.db")
    app_environment = os.getenv("APP_ENV", "development").strip().lower()
    rate_limit_storage = os.getenv("RATE_LIMIT_STORAGE_URI", "memory://").strip()
    default_rate_limit = os.getenv("RATE_LIMIT_DEFAULT", "120/minute").strip()
    login_rate_limit = os.getenv("LOGIN_RATE_LIMIT", "10/minute").strip()
    cors_origins = [
        origin.strip()
        for origin in os.getenv("CORS_ALLOW_ORIGINS", "").split(",")
        if origin.strip()
    ]
    if "*" in cors_origins:
        raise RuntimeError("CORS_ALLOW_ORIGINS must be an explicit origin allowlist")
    if app_environment == "production":
        if not db_url.startswith(("postgresql://", "postgresql+psycopg://")):
            raise RuntimeError("Production must use PostgreSQL; SQLite is development-only")
        if not rate_limit_storage.startswith(("redis://", "rediss://")):
            raise RuntimeError("Production rate limiting requires shared Redis storage")
    _trusted_proxy_networks()  # Fail fast on invalid CIDR configuration.
    engine = _engine(db_url)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    if create_schema:
        Base.metadata.create_all(engine)

    app = FastAPI(title="Team Rasad API", version="0.1.0")
    if cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=cors_origins,
            allow_credentials=False,
            allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
            allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
            max_age=600,
        )
    limiter = Limiter(
        key_func=_rate_limit_key,
        application_limits=[default_rate_limit] if default_rate_limit else [],
        storage_uri=rate_limit_storage,
        headers_enabled=True,
    )
    app.state.limiter = limiter
    app.state.rate_limit_storage_uri = rate_limit_storage
    app.state.rate_limit_storage_check = limiter._storage.check
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    app.add_middleware(SlowAPIMiddleware)
    app.state.engine = engine
    app.state.session_factory = factory
    app.state.jwt_secret = secret
    app.state.jwt_issuer = issuer
    app.state.access_token_minutes = token_minutes
    app.state.refresh_token_days = refresh_days
    app.state.livekit_url = livekit_url or os.getenv("LIVEKIT_URL")
    app.state.livekit_api_key = livekit_api_key or os.getenv("LIVEKIT_API_KEY")
    app.state.livekit_api_secret = livekit_api_secret or os.getenv("LIVEKIT_API_SECRET")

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
            raise HTTPException(
                status_code=401,
                detail="احراز هویت لازم است",
                headers={"WWW-Authenticate": "Bearer"},
            )
        try:
            claims = decode_access_token(
                credentials.credentials,
                secret=request.app.state.jwt_secret,
                issuer=request.app.state.jwt_issuer,
            )
            if claims.get("type") != "access":
                raise ValueError("invalid token type")
            user_id = int(claims["sub"])
            tenant_id = int(claims["tid"])
        except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
            raise HTTPException(
                status_code=401,
                detail="توکن نامعتبر یا منقضی است",
                headers={"WWW-Authenticate": "Bearer"},
            )
        user = db.scalar(
            select(User)
            .join(Organization, Organization.id == User.tenant_id)
            .where(
                User.id == user_id,
                User.tenant_id == tenant_id,
                User.status == "active",
                Organization.status == "active",
            )
        )
        if user is None:
            raise HTTPException(
                status_code=401, detail="کاربر فعال نیست", headers={"WWW-Authenticate": "Bearer"}
            )
        return user

    def require_admin(user: User = Depends(current_user)) -> User:
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            raise HTTPException(status_code=403, detail="این عملیات نیازمند مجوز مدیر سازمان است")
        return user

    def require_owner(user: User = Depends(current_user)) -> User:
        if user.role != Role.OWNER.value:
            raise HTTPException(status_code=403, detail="این عملیات فقط در اختیار مالک سازمان است")
        return user

    def can_manage_team(user: User, team_id: int, db: Session) -> bool:
        if user.role in (Role.OWNER.value, Role.ADMIN.value):
            return True
        return (
            db.scalar(
                select(TeamMembership.id)
                .join(Team, Team.id == TeamMembership.team_id)
                .where(
                    TeamMembership.tenant_id == user.tenant_id,
                    TeamMembership.team_id == team_id,
                    TeamMembership.user_id == user.id,
                    TeamMembership.team_role == Role.TEAM_LEAD.value,
                    Team.status == "active",
                )
            )
            is not None
        )

    def can_manage_channel(user: User, channel: Channel, db: Session) -> bool:
        if user.role in (Role.OWNER.value, Role.ADMIN.value):
            return True
        return channel.team_id is not None and can_manage_team(user, channel.team_id, db)

    def audit(
        db: Session,
        user: User,
        action: str,
        resource_type: str,
        resource_id: int | str | None = None,
        details: dict | None = None,
    ) -> None:
        db.add(
            AuditLog(
                tenant_id=user.tenant_id,
                actor_user_id=user.id,
                action=action,
                resource_type=resource_type,
                resource_id=str(resource_id) if resource_id is not None else None,
                details=json.dumps(details, ensure_ascii=False) if details else None,
            )
        )

    app.state.get_db = get_db
    app.state.current_user = current_user
    app.state.require_admin = require_admin
    app.state.audit = audit

    @app.get("/health")
    @limiter.exempt
    def health():
        return {"status": "ok"}

    @app.get("/health/ready")
    @limiter.exempt
    def readiness(request: Request):
        try:
            with request.app.state.engine.connect() as connection:
                connection.execute(text("SELECT 1"))
            if not request.app.state.rate_limit_storage_check():
                raise RuntimeError("Rate limit storage is unavailable")
        except Exception as exc:
            raise HTTPException(status_code=503, detail="سرویس‌های وابسته آماده نیستند") from exc
        return {"status": "ready"}

    def issue_tokens(
        user: User, request: Request, db: Session, family_id: str | None = None
    ) -> TokenResponse:
        now = datetime.now(timezone.utc)
        refresh_token = new_refresh_token()
        db.add(
            RefreshSession(
                tenant_id=user.tenant_id,
                user_id=user.id,
                family_id=family_id or str(uuid4()),
                token_hash=digest_refresh_token(refresh_token),
                expires_at=now + timedelta(days=request.app.state.refresh_token_days),
            )
        )
        access_token = create_access_token(
            user_id=user.id,
            tenant_id=user.tenant_id,
            secret=request.app.state.jwt_secret,
            issuer=request.app.state.jwt_issuer,
            minutes=request.app.state.access_token_minutes,
        )
        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=request.app.state.access_token_minutes * 60,
        )

    @app.post("/api/v1/auth/login", response_model=TokenResponse)
    @limiter.limit(login_rate_limit)
    def login(
        payload: LoginRequest,
        request: Request,
        response: Response,
        db: Session = Depends(get_db),
    ):
        org = db.scalar(
            select(Organization).where(
                Organization.code == payload.organization_code, Organization.status == "active"
            )
        )
        user = (
            None
            if org is None
            else db.scalar(
                select(User).where(
                    User.tenant_id == org.id, User.login == payload.login.strip().casefold()
                )
            )
        )
        if (
            user is None
            or user.status != "active"
            or not verify_password(payload.password, user.password_hash)
        ):
            raise HTTPException(
                status_code=401, detail="نام سازمان، نام کاربری یا رمز عبور نادرست است"
            )
        response = issue_tokens(user, request, db)
        db.commit()
        return response

    @app.post("/api/v1/auth/refresh", response_model=TokenResponse)
    def refresh(payload: RefreshRequest, request: Request, db: Session = Depends(get_db)):
        token_hash = digest_refresh_token(payload.refresh_token)
        session = db.scalar(
            select(RefreshSession).where(RefreshSession.token_hash == token_hash).with_for_update()
        )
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
            raise HTTPException(
                status_code=401,
                detail="استفاده مجدد از Refresh Token شناسایی شد؛ ورود دوباره لازم است",
            )
        if expiry <= now:
            session.revoked_at = now
            db.commit()
            raise HTTPException(status_code=401, detail="توکن Refresh منقضی شده است")
        user = db.scalar(
            select(User)
            .join(Organization, Organization.id == User.tenant_id)
            .where(
                User.id == session.user_id,
                User.tenant_id == session.tenant_id,
                User.status == "active",
                Organization.status == "active",
            )
        )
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
    def logout(
        payload: LogoutRequest, user: User = Depends(current_user), db: Session = Depends(get_db)
    ):
        session = db.scalar(
            select(RefreshSession).where(
                RefreshSession.token_hash == digest_refresh_token(payload.refresh_token),
                RefreshSession.user_id == user.id,
                RefreshSession.tenant_id == user.tenant_id,
                RefreshSession.revoked_at.is_(None),
            )
        )
        if session is not None:
            session.revoked_at = datetime.now(timezone.utc)
            audit(db, user, "auth.logout", "refresh_session", session.id)
            db.commit()
        return Response(status_code=204)

    @app.get("/api/v1/me", response_model=UserRead)
    def me(user: User = Depends(current_user)):
        return user

    @app.get("/api/v1/organization", response_model=OrganizationRead)
    def get_organization(user: User = Depends(current_user), db: Session = Depends(get_db)):
        org = db.scalar(
            select(Organization).where(
                Organization.id == user.tenant_id, Organization.status == "active"
            )
        )
        if org is None:
            raise HTTPException(status_code=404, detail="سازمان فعال یافت نشد")
        return org

    @app.patch("/api/v1/organization", response_model=OrganizationRead)
    def update_organization(
        payload: OrganizationPatch,
        user: User = Depends(require_owner),
        db: Session = Depends(get_db),
    ):
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise HTTPException(status_code=422, detail="حداقل یک فیلد برای تغییر لازم است")
        if any(value is None for value in values.values()):
            raise HTTPException(status_code=422, detail="مقدار null برای این فیلدها مجاز نیست")
        org = db.scalar(
            select(Organization).where(
                Organization.id == user.tenant_id, Organization.status == "active"
            )
        )
        if org is None:
            raise HTTPException(status_code=404, detail="سازمان فعال یافت نشد")
        if "code" in values:
            values["code"] = values["code"].strip().casefold()
            if len(values["code"]) < 2:
                raise HTTPException(status_code=422, detail="کد سازمان معتبر نیست")
        if "name" in values:
            values["name"] = values["name"].strip()
            if not values["name"]:
                raise HTTPException(status_code=422, detail="نام سازمان نمی‌تواند خالی باشد")
        for field, value in values.items():
            setattr(org, field, value)
        try:
            audit(
                db, user, "organization.update", "organization", org.id, {"fields": sorted(values)}
            )
            db.commit()
            db.refresh(org)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="کد سازمان قبلاً استفاده شده است")
        return org

    @app.post("/api/v1/presence/heartbeat")
    def presence_heartbeat(user: User = Depends(current_user), db: Session = Depends(get_db)):
        now = datetime.now(timezone.utc)
        user.last_seen_at = now
        db.commit()
        return {"last_seen_at": now.isoformat(), "online_window_seconds": 90}

    @app.get("/api/v1/admin/overview", response_model=AdminOverviewRead)
    def admin_overview(user: User = Depends(require_admin), db: Session = Depends(get_db)):
        tenant_id = user.tenant_id
        now = datetime.now(timezone.utc)
        online_since = now - timedelta(seconds=90)

        def count(model, *conditions) -> int:
            return int(
                db.scalar(
                    select(func.count())
                    .select_from(model)
                    .where(model.tenant_id == tenant_id, *conditions)
                )
                or 0
            )

        return {
            "tenant_id": tenant_id,
            "generated_at": now,
            "users_total": count(User),
            "users_active": count(User, User.status == "active"),
            "users_disabled": count(User, User.status == "disabled"),
            "users_online": count(User, User.status == "active", User.last_seen_at >= online_since),
            "teams_active": count(Team, Team.status == "active"),
            "zones_active": count(Zone, Zone.status == "active"),
            "channels_active": count(Channel, Channel.status == "active"),
            "devices_total": count(Device),
            "devices_simulated": count(Device, Device.is_simulated.is_(True)),
            "active_calls": count(CallSession, CallSession.status.in_(("ringing", "active"))),
            "last_activity_at": db.scalar(
                select(func.max(AuditLog.created_at)).where(AuditLog.tenant_id == tenant_id)
            ),
        }

    @app.get("/api/v1/users", response_model=list[UserRead])
    def list_users(user: User = Depends(require_admin), db: Session = Depends(get_db)):
        return list(
            db.scalars(select(User).where(User.tenant_id == user.tenant_id).order_by(User.id))
        )

    @app.post("/api/v1/users", response_model=UserRead, status_code=201)
    def create_user(
        payload: UserCreate, user: User = Depends(require_admin), db: Session = Depends(get_db)
    ):
        allowed_roles = {
            Role.ADMIN.value,
            Role.TEAM_LEAD.value,
            Role.OPERATOR.value,
            Role.VIEWER.value,
        }
        if payload.role not in allowed_roles:
            raise HTTPException(status_code=422, detail="نقش درخواستی قابل تخصیص نیست")
        if user.role != Role.OWNER.value and payload.role == Role.ADMIN.value:
            raise HTTPException(
                status_code=403, detail="فقط مالک سازمان می‌تواند مدیر سازمان ایجاد کند"
            )
        created = User(
            tenant_id=user.tenant_id,
            login=payload.login,
            display_name=payload.display_name.strip(),
            password_hash=hash_password(payload.password),
            role=payload.role,
        )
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

    @app.patch("/api/v1/users/{target_user_id}", response_model=UserRead)
    def update_user(
        target_user_id: int,
        payload: UserPatch,
        user: User = Depends(require_admin),
        db: Session = Depends(get_db),
    ):
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise HTTPException(status_code=422, detail="حداقل یک فیلد برای تغییر لازم است")
        if any(value is None for value in values.values()):
            raise HTTPException(status_code=422, detail="مقدار null برای این فیلدها مجاز نیست")
        target = db.scalar(
            select(User).where(User.id == target_user_id, User.tenant_id == user.tenant_id)
        )
        if target is None:
            raise HTTPException(status_code=404, detail="کاربر در این سازمان یافت نشد")
        if target.role == Role.OWNER.value or (
            user.role != Role.OWNER.value and target.role == Role.ADMIN.value
        ):
            raise HTTPException(
                status_code=403, detail="تغییر این حساب فقط در اختیار مالک سازمان است"
            )
        if target.id == user.id and ("role" in values or values.get("status") == "disabled"):
            raise HTTPException(
                status_code=409, detail="نمی‌توانید نقش یا وضعیت حساب خود را تغییر دهید"
            )
        if "role" in values:
            allowed_roles = {
                Role.ADMIN.value,
                Role.TEAM_LEAD.value,
                Role.OPERATOR.value,
                Role.VIEWER.value,
            }
            if values["role"] not in allowed_roles:
                raise HTTPException(status_code=422, detail="نقش درخواستی نامعتبر است")
            if user.role != Role.OWNER.value and values["role"] == Role.ADMIN.value:
                raise HTTPException(
                    status_code=403, detail="فقط مالک سازمان می‌تواند مدیر سازمان تعیین کند"
                )
        if "status" in values and values["status"] not in ("active", "disabled"):
            raise HTTPException(status_code=422, detail="وضعیت کاربر نامعتبر است")
        for field, value in values.items():
            if field == "display_name":
                value = value.strip()
                if not value:
                    raise HTTPException(status_code=422, detail="نام نمایشی نمی‌تواند خالی باشد")
            setattr(target, field, value)
        if values.get("status") == "disabled":
            db.execute(
                update(RefreshSession)
                .where(
                    RefreshSession.tenant_id == user.tenant_id,
                    RefreshSession.user_id == target.id,
                    RefreshSession.revoked_at.is_(None),
                )
                .values(revoked_at=datetime.now(timezone.utc))
            )
        audit(db, user, "user.update", "user", target.id, {"fields": sorted(values)})
        db.commit()
        db.refresh(target)
        return target

    @app.delete("/api/v1/users/{target_user_id}", status_code=204)
    def deactivate_user(
        target_user_id: int,
        user: User = Depends(require_admin),
        db: Session = Depends(get_db),
    ):
        target = db.scalar(
            select(User).where(User.id == target_user_id, User.tenant_id == user.tenant_id)
        )
        if target is None:
            raise HTTPException(status_code=404, detail="کاربر در این سازمان یافت نشد")
        if target.id == user.id or target.role == Role.OWNER.value:
            raise HTTPException(status_code=403, detail="حذف مالک یا حساب خودتان مجاز نیست")
        if user.role != Role.OWNER.value and target.role == Role.ADMIN.value:
            raise HTTPException(status_code=403, detail="فقط مالک سازمان می‌تواند مدیر را حذف کند")
        changed = target.status != "disabled"
        target.status = "disabled"
        db.execute(
            update(RefreshSession)
            .where(
                RefreshSession.tenant_id == user.tenant_id,
                RefreshSession.user_id == target.id,
                RefreshSession.revoked_at.is_(None),
            )
            .values(revoked_at=datetime.now(timezone.utc))
        )
        if changed:
            audit(
                db,
                user,
                "user.deactivate",
                "user",
                target.id,
                {"mode": "soft_delete"},
            )
        db.commit()
        return Response(status_code=204)

    @app.post("/api/v1/teams", response_model=TeamRead, status_code=201)
    def create_team(
        payload: TeamCreate, user: User = Depends(require_admin), db: Session = Depends(get_db)
    ):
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

    @app.patch("/api/v1/teams/{team_id}", response_model=TeamRead)
    def update_team(
        team_id: int,
        payload: TeamPatch,
        user: User = Depends(require_admin),
        db: Session = Depends(get_db),
    ):
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise HTTPException(status_code=422, detail="حداقل یک فیلد برای تغییر لازم است")
        if any(value is None for value in values.values()):
            raise HTTPException(status_code=422, detail="مقدار null برای این فیلدها مجاز نیست")
        team = db.scalar(select(Team).where(Team.id == team_id, Team.tenant_id == user.tenant_id))
        if team is None:
            raise HTTPException(status_code=404, detail="تیم در این سازمان یافت نشد")
        if values.get("status") not in (None, "active", "disabled"):
            raise HTTPException(status_code=422, detail="وضعیت تیم نامعتبر است")
        if "name" in values:
            values["name"] = values["name"].strip()
            if not values["name"]:
                raise HTTPException(status_code=422, detail="نام تیم نمی‌تواند خالی باشد")
        for field, value in values.items():
            setattr(team, field, value)
        try:
            audit(db, user, "team.update", "team", team.id, {"fields": sorted(values)})
            db.commit()
            db.refresh(team)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="تیمی با این نام از قبل وجود دارد")
        return team

    @app.get("/api/v1/teams", response_model=list[TeamRead])
    def list_teams(user: User = Depends(current_user), db: Session = Depends(get_db)):
        query = select(Team).where(Team.tenant_id == user.tenant_id)
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            query = query.join(TeamMembership, TeamMembership.team_id == Team.id).where(
                TeamMembership.user_id == user.id,
                TeamMembership.tenant_id == user.tenant_id,
                Team.status == "active",
            )
        return list(db.scalars(query.order_by(Team.id)).unique())

    @app.get("/api/v1/teams/{team_id}/members", response_model=list[TeamMemberRead])
    def list_team_members(
        team_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        team = db.scalar(select(Team).where(Team.id == team_id, Team.tenant_id == user.tenant_id))
        if team is None:
            raise HTTPException(status_code=404, detail="تیم در این سازمان یافت نشد")
        is_member = (
            db.scalar(
                select(TeamMembership.id).where(
                    TeamMembership.team_id == team.id,
                    TeamMembership.user_id == user.id,
                    TeamMembership.tenant_id == user.tenant_id,
                )
            )
            is not None
        )
        is_admin = user.role in (Role.OWNER.value, Role.ADMIN.value)
        if not is_admin and (
            team.status != "active" or not (is_member or can_manage_team(user, team.id, db))
        ):
            raise HTTPException(status_code=403, detail="به فهرست اعضای این تیم دسترسی ندارید")
        rows = db.execute(
            select(User.id, User.login, User.display_name, User.status, TeamMembership.team_role)
            .join(TeamMembership, TeamMembership.user_id == User.id)
            .where(
                TeamMembership.tenant_id == user.tenant_id,
                TeamMembership.team_id == team.id,
                User.tenant_id == user.tenant_id,
            )
            .order_by(User.display_name, User.id)
        )
        return [
            TeamMemberRead(
                user_id=r.id,
                login=r.login,
                display_name=r.display_name,
                status=r.status,
                team_role=r.team_role,
            )
            for r in rows
        ]

    @app.get("/api/v1/teams/{team_id}/eligible-users", response_model=list[UserCandidateRead])
    def search_eligible_users(
        team_id: int,
        q: str = Query(min_length=2, max_length=120),
        limit: int = Query(default=50, ge=1, le=100),
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        team = db.scalar(
            select(Team).where(
                Team.id == team_id, Team.tenant_id == user.tenant_id, Team.status == "active"
            )
        )
        if team is None:
            raise HTTPException(status_code=404, detail="تیم فعال در این سازمان یافت نشد")
        if not can_manage_team(user, team.id, db):
            raise HTTPException(
                status_code=403, detail="فقط مدیر یا سرپرست همین تیم می‌تواند اعضا را جست‌وجو کند"
            )
        query = q.strip()
        if len(query) < 2:
            raise HTTPException(status_code=422, detail="برای جست‌وجو حداقل دو نویسه وارد کنید")
        pattern = f"%{query}%"
        results = db.scalars(
            select(User)
            .where(
                User.tenant_id == user.tenant_id,
                User.status == "active",
                ~User.id.in_(
                    select(TeamMembership.user_id).where(
                        TeamMembership.team_id == team.id,
                        TeamMembership.tenant_id == user.tenant_id,
                    )
                ),
                (User.login.ilike(pattern) | User.display_name.ilike(pattern)),
            )
            .order_by(User.display_name, User.id)
            .limit(limit)
        )
        return list(results)

    @app.post("/api/v1/teams/{team_id}/members", status_code=204)
    def add_team_member(
        team_id: int,
        target_user_id: int,
        team_role: str = "operator",
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        team = db.scalar(select(Team).where(Team.id == team_id, Team.tenant_id == user.tenant_id))
        target = db.scalar(
            select(User).where(User.id == target_user_id, User.tenant_id == user.tenant_id)
        )
        if team is None or target is None:
            raise HTTPException(status_code=404, detail="تیم یا کاربر در این سازمان یافت نشد")
        if not can_manage_team(user, team.id, db):
            raise HTTPException(
                status_code=403, detail="فقط مدیر یا سرپرست همین تیم می‌تواند اعضا را مدیریت کند"
            )
        allowed_roles = (Role.TEAM_LEAD.value, Role.OPERATOR.value, Role.VIEWER.value)
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            allowed_roles = (Role.OPERATOR.value, Role.VIEWER.value)
        if team_role not in allowed_roles:
            raise HTTPException(status_code=422, detail="نقش تیمی نامعتبر یا خارج از مجوز شما است")
        db.add(
            TeamMembership(
                tenant_id=user.tenant_id, team_id=team.id, user_id=target.id, team_role=team_role
            )
        )
        try:
            audit(
                db,
                user,
                "team.member.add",
                "team",
                team.id,
                {"user_id": target.id, "role": team_role},
            )
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="کاربر از قبل عضو این تیم است")

    @app.delete("/api/v1/teams/{team_id}/members/{target_user_id}", status_code=204)
    def remove_team_member(
        team_id: int,
        target_user_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        team = db.scalar(select(Team).where(Team.id == team_id, Team.tenant_id == user.tenant_id))
        if team is None:
            raise HTTPException(status_code=404, detail="تیم در این سازمان یافت نشد")
        if not can_manage_team(user, team.id, db):
            raise HTTPException(
                status_code=403, detail="فقط مدیر یا سرپرست همین تیم می‌تواند اعضا را مدیریت کند"
            )
        membership = db.scalar(
            select(TeamMembership).where(
                TeamMembership.tenant_id == user.tenant_id,
                TeamMembership.team_id == team.id,
                TeamMembership.user_id == target_user_id,
            )
        )
        if membership is None:
            raise HTTPException(status_code=404, detail="عضویت در این تیم یافت نشد")
        db.delete(membership)
        audit(db, user, "team.member.remove", "team", team.id, {"user_id": target_user_id})
        db.commit()
        return Response(status_code=204)

    @app.post("/api/v1/zones", response_model=ZoneRead, status_code=201)
    def create_zone(
        payload: ZoneCreate, user: User = Depends(require_admin), db: Session = Depends(get_db)
    ):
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

    @app.patch("/api/v1/zones/{zone_id}", response_model=ZoneRead)
    def update_zone(
        zone_id: int,
        payload: ZonePatch,
        user: User = Depends(require_admin),
        db: Session = Depends(get_db),
    ):
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise HTTPException(status_code=422, detail="حداقل یک فیلد برای تغییر لازم است")
        if any(value is None for value in values.values()):
            raise HTTPException(status_code=422, detail="مقدار null برای این فیلدها مجاز نیست")
        zone = db.scalar(select(Zone).where(Zone.id == zone_id, Zone.tenant_id == user.tenant_id))
        if zone is None:
            raise HTTPException(status_code=404, detail="زون در این سازمان یافت نشد")
        if values.get("status") not in (None, "active", "disabled"):
            raise HTTPException(status_code=422, detail="وضعیت زون نامعتبر است")
        if "name" in values:
            values["name"] = values["name"].strip()
            if not values["name"]:
                raise HTTPException(status_code=422, detail="نام زون نمی‌تواند خالی باشد")
        for field, value in values.items():
            setattr(zone, field, value)
        try:
            audit(db, user, "zone.update", "zone", zone.id, {"fields": sorted(values)})
            db.commit()
            db.refresh(zone)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="زونی با این نام از قبل وجود دارد")
        return zone

    @app.get("/api/v1/zones", response_model=list[ZoneRead])
    def list_zones(user: User = Depends(current_user), db: Session = Depends(get_db)):
        query = select(Zone).where(Zone.tenant_id == user.tenant_id)
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            active_team_ids = (
                select(TeamMembership.team_id)
                .join(Team, Team.id == TeamMembership.team_id)
                .where(
                    TeamMembership.user_id == user.id,
                    TeamMembership.tenant_id == user.tenant_id,
                    Team.status == "active",
                )
            )
            direct_channel_ids = select(ChannelMembership.channel_id).where(
                ChannelMembership.user_id == user.id, ChannelMembership.tenant_id == user.tenant_id
            )
            query = query.join(Channel, Channel.zone_id == Zone.id).where(
                Zone.status == "active",
                Channel.status == "active",
                Channel.tenant_id == user.tenant_id,
                Channel.team_id.is_(None) | Channel.team_id.in_(active_team_ids),
                Channel.team_id.in_(active_team_ids) | Channel.id.in_(direct_channel_ids),
            )
        return list(db.scalars(query.order_by(Zone.id)).unique())

    @app.post("/api/v1/channels", response_model=ChannelRead, status_code=201)
    def create_channel(
        payload: ChannelCreate, user: User = Depends(require_admin), db: Session = Depends(get_db)
    ):
        zone = db.scalar(
            select(Zone).where(Zone.id == payload.zone_id, Zone.tenant_id == user.tenant_id)
        )
        team = (
            None
            if payload.team_id is None
            else db.scalar(
                select(Team).where(Team.id == payload.team_id, Team.tenant_id == user.tenant_id)
            )
        )
        if zone is None or (payload.team_id is not None and team is None):
            raise HTTPException(status_code=404, detail="زون یا تیم در این سازمان یافت نشد")
        row = Channel(
            tenant_id=user.tenant_id,
            zone_id=zone.id,
            team_id=team.id if team else None,
            name=payload.name.strip(),
            channel_code=payload.channel_code.strip().upper(),
            priority=payload.priority,
        )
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

    @app.patch("/api/v1/channels/{channel_id}", response_model=ChannelRead)
    def update_channel(
        channel_id: int,
        payload: ChannelPatch,
        user: User = Depends(require_admin),
        db: Session = Depends(get_db),
    ):
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise HTTPException(status_code=422, detail="حداقل یک فیلد برای تغییر لازم است")
        if any(value is None and field != "team_id" for field, value in values.items()):
            raise HTTPException(status_code=422, detail="مقدار null برای این فیلدها مجاز نیست")
        channel = db.scalar(
            select(Channel).where(Channel.id == channel_id, Channel.tenant_id == user.tenant_id)
        )
        if channel is None:
            raise HTTPException(status_code=404, detail="کانال در این سازمان یافت نشد")
        zone_id = values.get("zone_id", channel.zone_id)
        zone = db.scalar(select(Zone).where(Zone.id == zone_id, Zone.tenant_id == user.tenant_id))
        if zone is None:
            raise HTTPException(status_code=404, detail="زون در این سازمان یافت نشد")
        if "team_id" in values and values["team_id"] is not None:
            team = db.scalar(
                select(Team).where(Team.id == values["team_id"], Team.tenant_id == user.tenant_id)
            )
            if team is None:
                raise HTTPException(status_code=404, detail="تیم در این سازمان یافت نشد")
        if values.get("status") not in (None, "active", "disabled"):
            raise HTTPException(status_code=422, detail="وضعیت کانال نامعتبر است")
        if "name" in values:
            values["name"] = values["name"].strip()
            if not values["name"]:
                raise HTTPException(status_code=422, detail="نام کانال نمی‌تواند خالی باشد")
        if "channel_code" in values:
            values["channel_code"] = values["channel_code"].strip().upper()
            if not values["channel_code"]:
                raise HTTPException(status_code=422, detail="کد کانال نمی‌تواند خالی باشد")
        for field, value in values.items():
            setattr(channel, field, value)
        try:
            audit(db, user, "channel.update", "channel", channel.id, {"fields": sorted(values)})
            db.commit()
            db.refresh(channel)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="نام کانال در این زون تکراری است")
        return channel

    @app.post("/api/v1/devices", response_model=DeviceRead, status_code=201)
    def create_device(
        payload: DeviceCreate,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        is_admin = user.role in (Role.OWNER.value, Role.ADMIN.value)
        if not is_admin and (
            user.role != Role.TEAM_LEAD.value
            or payload.team_id is None
            or not can_manage_team(user, payload.team_id, db)
        ):
            raise HTTPException(status_code=403, detail="مدیریت دستگاه در این محدوده مجاز نیست")
        if payload.team_id is None:
            team = None
        else:
            team = db.scalar(
                select(Team).where(
                    Team.id == payload.team_id,
                    Team.tenant_id == user.tenant_id,
                    Team.status == "active",
                )
            )
            if team is None:
                raise HTTPException(status_code=404, detail="تیم فعال در این سازمان یافت نشد")
        row = Device(
            tenant_id=user.tenant_id,
            team_id=team.id if team else None,
            device_code=payload.device_code,
            display_name=payload.display_name.strip(),
            model_name=payload.model_name.strip(),
            is_simulated=True,
        )
        db.add(row)
        try:
            db.flush()
            audit(
                db,
                user,
                "device.create",
                "device",
                row.id,
                {"device_code": row.device_code, "team_id": row.team_id, "simulated": True},
            )
            db.commit()
            db.refresh(row)
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="این شناسه دستگاه در سازمان ثبت شده است")
        return row

    @app.get("/api/v1/devices", response_model=list[DeviceRead])
    def list_devices(
        q: str | None = Query(default=None, min_length=2, max_length=100),
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        query = select(Device).where(Device.tenant_id == user.tenant_id)
        if user.role == Role.TEAM_LEAD.value:
            managed_team_ids = select(TeamMembership.team_id).where(
                TeamMembership.user_id == user.id,
                TeamMembership.tenant_id == user.tenant_id,
                TeamMembership.team_role == Role.TEAM_LEAD.value,
            )
            query = query.where(Device.team_id.in_(managed_team_ids))
        elif user.role not in (Role.OWNER.value, Role.ADMIN.value):
            team_ids = select(TeamMembership.team_id).where(
                TeamMembership.user_id == user.id,
                TeamMembership.tenant_id == user.tenant_id,
            )
            query = query.where(
                Device.status == "active",
                Device.team_id.is_not(None),
                Device.team_id.in_(team_ids),
            )
        if q:
            pattern = f"%{q.strip()}%"
            query = query.where(
                Device.device_code.ilike(pattern)
                | Device.display_name.ilike(pattern)
                | Device.model_name.ilike(pattern)
            )
        return list(db.scalars(query.order_by(Device.id)))

    @app.patch("/api/v1/devices/{device_id}", response_model=DeviceRead)
    def update_device(
        device_id: int,
        payload: DevicePatch,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise HTTPException(status_code=422, detail="حداقل یک فیلد برای تغییر لازم است")
        if any(value is None and field != "team_id" for field, value in values.items()):
            raise HTTPException(status_code=422, detail="مقدار خالی برای این فیلدها مجاز نیست")
        row = db.scalar(
            select(Device).where(Device.id == device_id, Device.tenant_id == user.tenant_id)
        )
        if row is None:
            raise HTTPException(status_code=404, detail="دستگاه در این سازمان یافت نشد")
        is_admin = user.role in (Role.OWNER.value, Role.ADMIN.value)
        if not is_admin and (row.team_id is None or not can_manage_team(user, row.team_id, db)):
            raise HTTPException(status_code=403, detail="مدیریت این دستگاه در محدوده شما مجاز نیست")
        if "team_id" in values:
            new_team_id = values["team_id"]
            if new_team_id is None:
                if not is_admin:
                    raise HTTPException(
                        status_code=403, detail="فقط مدیر می‌تواند دستگاه را از تیم جدا کند"
                    )
            else:
                team = db.scalar(
                    select(Team).where(
                        Team.id == new_team_id,
                        Team.tenant_id == user.tenant_id,
                        Team.status == "active",
                    )
                )
                if team is None:
                    raise HTTPException(status_code=404, detail="تیم فعال در این سازمان یافت نشد")
                if not is_admin and not can_manage_team(user, team.id, db):
                    raise HTTPException(
                        status_code=403, detail="انتقال دستگاه به این تیم مجاز نیست"
                    )
        if values.get("status") not in (None, "active", "disabled"):
            raise HTTPException(status_code=422, detail="وضعیت دستگاه نامعتبر است")
        for field in ("display_name", "model_name"):
            if field in values:
                values[field] = values[field].strip()
                if not values[field]:
                    raise HTTPException(status_code=422, detail="نام دستگاه نمی‌تواند خالی باشد")
        for field, value in values.items():
            setattr(row, field, value)
        audit(db, user, "device.update", "device", row.id, {"fields": sorted(values)})
        db.commit()
        db.refresh(row)
        return row

    @app.get("/api/v1/channels", response_model=list[ChannelRead])
    def list_channels(user: User = Depends(current_user), db: Session = Depends(get_db)):
        query = select(Channel).where(Channel.tenant_id == user.tenant_id)
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            team_ids = (
                select(TeamMembership.team_id)
                .join(Team, Team.id == TeamMembership.team_id)
                .where(
                    TeamMembership.user_id == user.id,
                    TeamMembership.tenant_id == user.tenant_id,
                    Team.status == "active",
                )
            )
            channel_ids = select(ChannelMembership.channel_id).where(
                ChannelMembership.user_id == user.id, ChannelMembership.tenant_id == user.tenant_id
            )
            query = query.where(Channel.status == "active")
            query = query.where(Channel.team_id.is_(None) | Channel.team_id.in_(team_ids))
            query = query.where((Channel.team_id.in_(team_ids)) | (Channel.id.in_(channel_ids)))
        return list(db.scalars(query.order_by(Channel.id)).unique())

    @app.post("/api/v1/channels/{channel_id}/members", status_code=204)
    def add_channel_member(
        channel_id: int,
        target_user_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        channel = db.scalar(
            select(Channel).where(Channel.id == channel_id, Channel.tenant_id == user.tenant_id)
        )
        target = db.scalar(
            select(User).where(User.id == target_user_id, User.tenant_id == user.tenant_id)
        )
        if channel is None or target is None:
            raise HTTPException(status_code=404, detail="کانال یا کاربر در این سازمان یافت نشد")
        if not can_manage_channel(user, channel, db):
            raise HTTPException(
                status_code=403, detail="فقط مدیر یا سرپرست تیم کانال می‌تواند اعضا را مدیریت کند"
            )
        if user.role not in (Role.OWNER.value, Role.ADMIN.value):
            team_membership = db.scalar(
                select(TeamMembership.id).where(
                    TeamMembership.team_id == channel.team_id,
                    TeamMembership.user_id == target.id,
                    TeamMembership.tenant_id == user.tenant_id,
                )
            )
            if team_membership is None:
                raise HTTPException(status_code=409, detail="عضو کانال تیمی باید ابتدا عضو تیم شود")
        db.add(
            ChannelMembership(tenant_id=user.tenant_id, channel_id=channel.id, user_id=target.id)
        )
        try:
            audit(db, user, "channel.member.add", "channel", channel.id, {"user_id": target.id})
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="کاربر از قبل عضو این کانال است")

    @app.delete("/api/v1/channels/{channel_id}/members/{target_user_id}", status_code=204)
    def remove_channel_member(
        channel_id: int,
        target_user_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        channel = db.scalar(
            select(Channel).where(Channel.id == channel_id, Channel.tenant_id == user.tenant_id)
        )
        if channel is None:
            raise HTTPException(status_code=404, detail="کانال در این سازمان یافت نشد")
        if not can_manage_channel(user, channel, db):
            raise HTTPException(
                status_code=403, detail="فقط مدیر یا سرپرست تیم کانال می‌تواند اعضا را مدیریت کند"
            )
        membership = db.scalar(
            select(ChannelMembership).where(
                ChannelMembership.tenant_id == user.tenant_id,
                ChannelMembership.channel_id == channel.id,
                ChannelMembership.user_id == target_user_id,
            )
        )
        if membership is None:
            raise HTTPException(status_code=404, detail="عضویت در این کانال یافت نشد")
        db.delete(membership)
        audit(db, user, "channel.member.remove", "channel", channel.id, {"user_id": target_user_id})
        db.commit()
        return Response(status_code=204)

    @app.get("/api/v1/audit-logs", response_model=list[AuditRead])
    def list_audit_logs(
        user: User = Depends(require_admin), db: Session = Depends(get_db), limit: int = 100
    ):
        if not 1 <= limit <= 500:
            raise HTTPException(status_code=422, detail="limit باید بین 1 و 500 باشد")
        rows = db.scalars(
            select(AuditLog)
            .where(AuditLog.tenant_id == user.tenant_id)
            .order_by(AuditLog.id.desc())
            .limit(limit)
        )
        return [
            {
                "id": row.id,
                "tenant_id": row.tenant_id,
                "actor_user_id": row.actor_user_id,
                "action": row.action,
                "resource_type": row.resource_type,
                "resource_id": row.resource_id,
                "outcome": row.outcome,
                "created_at": row.created_at.isoformat(),
            }
            for row in rows
        ]

    register_chat_routes(app, get_db, current_user, audit)
    register_location_routes(app, get_db, current_user, audit)
    register_call_routes(app, get_db, current_user, audit)
    register_device_import_routes(app, get_db, current_user, can_manage_team, audit)
    return app


app = create_app()
