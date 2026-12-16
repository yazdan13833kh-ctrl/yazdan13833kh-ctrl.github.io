from datetime import datetime, timezone
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_serializer,
    field_validator,
    model_validator,
)


class OrganizationPatch(BaseModel):
    code: str | None = Field(default=None, min_length=2, max_length=80)
    name: str | None = Field(default=None, min_length=1, max_length=160)


class OrganizationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    code: str
    name: str
    status: str


class LoginRequest(BaseModel):
    organization_code: str = Field(min_length=1, max_length=80)
    login: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=1, max_length=256)

    @field_validator("organization_code", "login")
    @classmethod
    def normalize_identity(cls, value: str) -> str:
        return value.strip().casefold()


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=32, max_length=256)


class LogoutRequest(RefreshRequest):
    pass


class UserCreate(BaseModel):
    login: str = Field(min_length=2, max_length=120)
    display_name: str = Field(min_length=1, max_length=160)
    password: str = Field(min_length=12, max_length=256)
    role: str = "operator"

    @field_validator("login")
    @classmethod
    def normalize_login(cls, value: str) -> str:
        return value.strip().casefold()


class UserPatch(BaseModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=160)
    role: str | None = None
    status: str | None = None


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    tenant_id: int
    login: str
    display_name: str
    role: str
    status: str
    last_seen_at: datetime | None = None

    @field_serializer("last_seen_at")
    def serialize_last_seen_at(self, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class AdminOverviewRead(BaseModel):
    tenant_id: int
    generated_at: datetime
    users_total: int
    users_active: int
    users_disabled: int
    users_online: int
    teams_active: int
    zones_active: int
    channels_active: int
    devices_total: int
    devices_simulated: int
    active_calls: int
    last_activity_at: datetime | None = None

    @field_serializer("generated_at", "last_activity_at")
    def serialize_utc_datetime(self, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class NamedCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)


class TeamCreate(NamedCreate):
    pass


class TeamPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    status: str | None = None


class ZoneCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)


class ZonePatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    status: str | None = None


class DeviceCreate(BaseModel):
    device_code: str = Field(min_length=2, max_length=80)
    display_name: str = Field(min_length=1, max_length=160)
    model_name: str = Field(default="RADIO-SIM", min_length=1, max_length=80)
    team_id: int | None = Field(default=None, gt=0)

    @field_validator("device_code")
    @classmethod
    def normalize_device_code(cls, value: str) -> str:
        return value.strip().upper()


class DevicePatch(BaseModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=160)
    model_name: str | None = Field(default=None, min_length=1, max_length=80)
    team_id: int | None = Field(default=None, gt=0)
    status: str | None = None


class ChannelCreate(BaseModel):
    zone_id: int = Field(gt=0)
    team_id: int | None = Field(default=None, gt=0)
    name: str = Field(min_length=1, max_length=120)
    channel_code: str = Field(min_length=1, max_length=24)
    priority: int = Field(default=0, ge=0, le=100)


class ChannelPatch(BaseModel):
    zone_id: int | None = Field(default=None, gt=0)
    team_id: int | None = Field(default=None, gt=0)
    name: str | None = Field(default=None, min_length=1, max_length=120)
    channel_code: str | None = Field(default=None, min_length=1, max_length=24)
    priority: int | None = Field(default=None, ge=0, le=100)
    status: str | None = None


class UserCandidateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    login: str
    display_name: str


class TeamMemberRead(BaseModel):
    user_id: int
    login: str
    display_name: str
    status: str
    team_role: str


class TeamRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    tenant_id: int
    name: str
    status: str


class ZoneRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    tenant_id: int
    name: str
    status: str


class ChannelRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    tenant_id: int
    zone_id: int
    team_id: int | None
    name: str
    channel_code: str
    priority: int
    status: str


class DeviceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    tenant_id: int
    team_id: int | None
    device_code: str
    display_name: str
    model_name: str
    status: str
    is_simulated: bool


class DeviceImportRowInput(BaseModel):
    source_row: int = Field(ge=2, le=1001)
    device_code: str = Field(default="", max_length=10000)
    display_name: str = Field(default="", max_length=10000)
    model_name: str | None = Field(default=None, max_length=10000)
    team_id: int | str | None = None


class DeviceImportRowRead(BaseModel):
    source_row: int
    device_code: str
    display_name: str
    model_name: str
    team_id: int | None
    errors: list[str] = Field(default_factory=list)
    device_id: int | None = None


class DeviceImportPreviewRead(BaseModel):
    total_rows: int
    valid_rows: int
    error_rows: int
    rows: list[DeviceImportRowRead]


class DeviceImportCommitRequest(BaseModel):
    rows: list[DeviceImportRowInput] = Field(min_length=1, max_length=1000)


class DeviceImportResultRead(BaseModel):
    imported_rows: int
    error_rows: int
    rows: list[DeviceImportRowRead]


class CallCreate(BaseModel):
    team_id: int = Field(gt=0)
    participant_user_ids: list[int] = Field(min_length=1, max_length=24)
    mode: str

    @field_validator("mode")
    @classmethod
    def validate_mode(cls, value: str) -> str:
        if value not in ("duplex", "ptt"):
            raise ValueError("حالت تماس باید duplex یا ptt باشد")
        return value

    @field_validator("participant_user_ids")
    @classmethod
    def validate_participants(cls, value: list[int]) -> list[int]:
        if any(user_id <= 0 for user_id in value):
            raise ValueError("شناسهٔ شرکت‌کننده باید مثبت باشد")
        if len(set(value)) != len(value):
            raise ValueError("فهرست شرکت‌کنندگان نباید شناسهٔ تکراری داشته باشد")
        return value


class CallParticipantRead(BaseModel):
    user_id: int
    display_name: str
    state: str


class CallRead(BaseModel):
    id: int
    team_id: int
    kind: str
    mode: str
    status: str
    created_by_user_id: int
    created_at: datetime
    started_at: datetime | None
    ended_at: datetime | None
    floor_holder_user_id: int | None
    floor_lease_until: datetime | None
    participants: list[CallParticipantRead]


class CallJoinTokenRead(BaseModel):
    call_id: int
    server_url: str
    participant_token: str
    mode: str
    can_publish: bool
    token_expires_in_seconds: int


class CallFloorRead(BaseModel):
    call_id: int
    holder_user_id: int | None
    lease_expires_at: datetime | None


class LocationShiftCreate(BaseModel):
    team_id: int = Field(gt=0)
    consent: bool


class LocationShiftRead(BaseModel):
    id: int
    team_id: int
    started_at: datetime
    ended_at: datetime | None
    consented_at: datetime


class LocationPointCreate(BaseModel):
    client_point_id: UUID
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)
    accuracy_m: float = Field(gt=0, le=10000, allow_inf_nan=False)
    captured_at: datetime


class LocationPointRead(BaseModel):
    id: int
    team_id: int
    user_id: int
    display_name: str
    latitude: float
    longitude: float
    accuracy_m: float
    captured_at: datetime
    received_at: datetime
    expires_at: datetime


class ConversationCreate(BaseModel):
    kind: str
    member_user_ids: list[int] = Field(min_length=1, max_length=49)
    title: str | None = Field(default=None, max_length=160)

    @field_validator("kind")
    @classmethod
    def validate_kind(cls, value: str) -> str:
        if value not in ("direct", "group"):
            raise ValueError("نوع گفت‌وگو باید direct یا group باشد")
        return value

    @model_validator(mode="after")
    def validate_members(self):
        if len(set(self.member_user_ids)) != len(self.member_user_ids):
            raise ValueError("شناسه اعضا نباید تکراری باشد")
        if self.kind == "direct" and len(self.member_user_ids) != 1:
            raise ValueError("گفت‌وگوی خصوصی باید یک عضو دیگر داشته باشد")
        if self.kind == "group" and len(self.member_user_ids) < 2:
            raise ValueError("گروه باید دست‌کم دو عضو دیگر داشته باشد")
        return self


class ChatContactRead(BaseModel):
    id: int
    display_name: str
    role: str


class ConversationRead(BaseModel):
    key: str
    kind: str
    title: str | None
    member_user_ids: list[int]
    member_names: list[str]
    channel_id: int | None = None
    channel_name: str | None = None
    updated_at: str | None = None


class MessageCreate(BaseModel):
    client_message_id: UUID
    body: str = Field(min_length=1, max_length=4000)

    @field_validator("body")
    @classmethod
    def normalize_body(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("متن پیام نمی‌تواند خالی باشد")
        return value


class MessageRead(BaseModel):
    id: int
    conversation_id: int | None
    channel_id: int | None
    sender_user_id: int
    sender_display_name: str
    client_message_id: UUID
    kind: str
    body: str | None
    voice_size_bytes: int | None = None
    voice_duration_seconds: int | None = None
    voice_available: bool = False
    created_at: str
    expires_at: str | None = None
    delivered_count: int = 0
    read_count: int = 0


class AuditRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    tenant_id: int
    actor_user_id: int | None
    action: str
    resource_type: str
    resource_id: str | None
    outcome: str
    created_at: str
