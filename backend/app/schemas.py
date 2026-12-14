from pydantic import BaseModel, ConfigDict, Field, field_validator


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


class ZoneCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)


class ChannelCreate(BaseModel):
    zone_id: int = Field(gt=0)
    team_id: int | None = Field(default=None, gt=0)
    name: str = Field(min_length=1, max_length=120)
    channel_code: str = Field(min_length=1, max_length=24)
    priority: int = Field(default=0, ge=0, le=100)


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
