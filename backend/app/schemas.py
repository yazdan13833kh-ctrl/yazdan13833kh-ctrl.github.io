from pydantic import BaseModel, ConfigDict, Field, field_validator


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
