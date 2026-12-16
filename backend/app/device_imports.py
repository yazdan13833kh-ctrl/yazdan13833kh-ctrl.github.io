from __future__ import annotations

from collections.abc import Callable, Generator
from io import BytesIO
from typing import Any
from zipfile import BadZipFile, ZipFile

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from openpyxl import load_workbook
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .models import Device, Role, Team, User
from .schemas import (
    DeviceCreate,
    DeviceImportCommitRequest,
    DeviceImportPreviewRead,
    DeviceImportResultRead,
    DeviceImportRowInput,
    DeviceImportRowRead,
)

MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_IMPORT_ROWS = 1000
MAX_UNCOMPRESSED_BYTES = 20 * 1024 * 1024
MAX_ZIP_ENTRIES = 1000

HEADER_ALIASES = {
    "device_code": {"device_code", "device code", "code", "کد دستگاه", "شناسه دستگاه"},
    "display_name": {"display_name", "display name", "name", "نام دستگاه", "نام نمایشی"},
    "model_name": {"model_name", "model name", "model", "مدل", "مدل دستگاه"},
    "team_id": {"team_id", "team id", "شناسه تیم", "کد تیم"},
}
FIELD_LABELS = {
    "device_code": "شناسه دستگاه",
    "display_name": "نام نمایشی",
    "model_name": "مدل",
    "team_id": "شناسه تیم",
}


def _header_key(value: Any) -> str:
    normalized = str(value or "").strip().casefold().replace("_", " ")
    for key, aliases in HEADER_ALIASES.items():
        if normalized in {alias.casefold().replace("_", " ") for alias in aliases}:
            return key
    return ""


def _cell_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def _parse_team_id(value: Any) -> Any:
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    if isinstance(value, bool):
        return str(value).lower()
    if isinstance(value, float):
        return int(value) if value.is_integer() else str(value)
    return value


def _read_xlsx(content: bytes) -> list[DeviceImportRowInput]:
    try:
        with ZipFile(BytesIO(content)) as archive:
            entries = archive.infolist()
            if (
                len(entries) > MAX_ZIP_ENTRIES
                or sum(entry.file_size for entry in entries) > MAX_UNCOMPRESSED_BYTES
            ):
                raise HTTPException(
                    status_code=413, detail="ساختار فشردهٔ فایل Excel بیش از حد بزرگ است"
                )
    except BadZipFile as exc:
        raise HTTPException(status_code=422, detail="فایل Excel معتبر یا قابل‌خواندن نیست") from exc

    try:
        workbook = load_workbook(BytesIO(content), read_only=True, data_only=True)
    except Exception as exc:
        raise HTTPException(status_code=422, detail="فایل Excel معتبر یا قابل‌خواندن نیست") from exc

    try:
        if not workbook.worksheets:
            raise HTTPException(status_code=422, detail="فایل Excel هیچ برگه‌ای ندارد")
        sheet = workbook.worksheets[0]
        if sheet.max_row is not None and sheet.max_row > MAX_IMPORT_ROWS + 1:
            raise HTTPException(
                status_code=413,
                detail=f"فایل حداکثر {MAX_IMPORT_ROWS} ردیف داده می‌تواند داشته باشد",
            )
        iterator = sheet.iter_rows(values_only=True)
        header_values = next(iterator, None)
        if not header_values:
            raise HTTPException(status_code=422, detail="ردیف عنوان ستون‌ها خالی است")

        header_map: dict[str, int] = {}
        for index, value in enumerate(header_values):
            key = _header_key(value)
            if key and key in header_map:
                raise HTTPException(status_code=422, detail="عنوان یک ستون در فایل تکراری است")
            if key:
                header_map[key] = index
        missing = {"device_code", "display_name"} - header_map.keys()
        if missing:
            labels = "، ".join(FIELD_LABELS[key] for key in sorted(missing))
            raise HTTPException(
                status_code=422,
                detail=f"ستون‌های ضروری پیدا نشدند: {labels}",
            )

        rows: list[DeviceImportRowInput] = []
        for source_row, values in enumerate(iterator, start=2):
            if not values or all(value is None or _cell_text(value) == "" for value in values):
                continue
            raw: dict[str, Any] = {
                "source_row": source_row,
                "device_code": _cell_text(values[header_map["device_code"]])[:10000]
                if header_map["device_code"] < len(values)
                else "",
                "display_name": _cell_text(values[header_map["display_name"]])[:10000]
                if header_map["display_name"] < len(values)
                else "",
                "model_name": "RADIO-SIM",
                "team_id": None,
            }
            if "model_name" in header_map and header_map["model_name"] < len(values):
                raw["model_name"] = _cell_text(values[header_map["model_name"]]) or "RADIO-SIM"
            if "team_id" in header_map and header_map["team_id"] < len(values):
                raw["team_id"] = _parse_team_id(values[header_map["team_id"]])
            rows.append(DeviceImportRowInput.model_validate(raw))
            if len(rows) > MAX_IMPORT_ROWS:
                raise HTTPException(
                    status_code=413,
                    detail=f"فایل حداکثر {MAX_IMPORT_ROWS} ردیف داده می‌تواند داشته باشد",
                )
        if not rows:
            raise HTTPException(status_code=422, detail="هیچ ردیف داده‌ای برای ورود وجود ندارد")
        return rows
    finally:
        workbook.close()


def _can_import(user: User) -> bool:
    return user.role in (Role.OWNER.value, Role.ADMIN.value, Role.TEAM_LEAD.value)


def _validated_rows(
    rows: list[DeviceImportRowInput],
    user: User,
    db: Session,
    can_manage_team: Callable[[User, int, Session], bool],
) -> list[DeviceImportRowRead]:
    if not _can_import(user):
        raise HTTPException(status_code=403, detail="مجوز ورود دستگاه در این نقش وجود ندارد")

    normalized: list[tuple[DeviceImportRowRead, DeviceCreate | None]] = []
    for row in rows:
        errors: list[str] = []
        raw_team_id = _parse_team_id(row.team_id)
        try:
            payload = DeviceCreate.model_validate(
                {
                    "device_code": row.device_code,
                    "display_name": row.display_name,
                    "model_name": row.model_name or "RADIO-SIM",
                    "team_id": raw_team_id,
                }
            )
        except ValidationError as exc:
            field_errors: set[str] = set()
            for error in exc.errors():
                field = str(error["loc"][0]) if error["loc"] else ""
                field_errors.add(FIELD_LABELS.get(field, "مقادیر ردیف"))
            errors.extend(f"{field} نامعتبر یا خالی است." for field in sorted(field_errors))
            payload = None

        code = payload.device_code if payload else row.device_code.strip().upper()[:200]
        display_name = payload.display_name.strip() if payload else row.display_name.strip()[:200]
        model_name = (
            payload.model_name.strip() if payload else (row.model_name or "RADIO-SIM").strip()[:100]
        )
        team_id = payload.team_id if payload else None
        if payload is not None:
            if not payload.device_code:
                errors.append("شناسه دستگاه نمی‌تواند خالی باشد.")
            if not payload.display_name.strip():
                errors.append("نام نمایشی نمی‌تواند خالی باشد.")
            if not payload.model_name.strip():
                errors.append("مدل نمی‌تواند خالی باشد.")
            if user.role == Role.TEAM_LEAD.value and team_id is None:
                errors.append("سرپرست تیم باید شناسهٔ یکی از تیم‌های تحت مدیریت را وارد کند.")
            elif team_id is not None:
                team = db.scalar(
                    select(Team).where(
                        Team.id == team_id,
                        Team.tenant_id == user.tenant_id,
                        Team.status == "active",
                    )
                )
                if team is None or not can_manage_team(user, team_id, db):
                    errors.append("تیم انتخاب‌شده فعال نیست یا در محدودهٔ مجاز شما قرار ندارد.")
        normalized.append(
            (
                DeviceImportRowRead(
                    source_row=row.source_row,
                    device_code=code,
                    display_name=display_name,
                    model_name=model_name,
                    team_id=team_id,
                    errors=errors,
                ),
                payload,
            )
        )

    codes = {result.device_code for result, payload in normalized if payload is not None}
    existing = (
        set(
            db.scalars(
                select(Device.device_code).where(
                    Device.tenant_id == user.tenant_id,
                    Device.device_code.in_(codes),
                )
            )
        )
        if codes
        else set()
    )
    seen: set[str] = set()
    result_rows: list[DeviceImportRowRead] = []
    for result, payload in normalized:
        if payload is not None:
            if result.device_code in existing:
                result.errors.append("این شناسه از قبل در سازمان ثبت شده است.")
            if result.device_code in seen:
                result.errors.append("شناسهٔ دستگاه در فایل تکرار شده است.")
            elif not result.errors:
                seen.add(result.device_code)
        result_rows.append(result)
    return result_rows


def _preview(rows: list[DeviceImportRowRead]) -> DeviceImportPreviewRead:
    error_count = sum(bool(row.errors) for row in rows)
    return DeviceImportPreviewRead(
        total_rows=len(rows),
        valid_rows=len(rows) - error_count,
        error_rows=error_count,
        rows=rows,
    )


def register_device_import_routes(
    app: FastAPI,
    get_db: Callable[..., Generator[Session, None, None]],
    current_user: Callable[..., User],
    can_manage_team: Callable[[User, int, Session], bool],
    audit: Callable[..., None],
) -> None:
    @app.post("/api/v1/devices/import/preview", response_model=DeviceImportPreviewRead)
    async def preview_device_import(
        file: UploadFile = File(...),
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ) -> DeviceImportPreviewRead:
        if not _can_import(user):
            raise HTTPException(status_code=403, detail="مجوز ورود دستگاه در این نقش وجود ندارد")
        if not file.filename or not file.filename.lower().endswith(".xlsx"):
            raise HTTPException(
                status_code=415, detail="فقط فایل Excel با پسوند .xlsx پذیرفته می‌شود"
            )
        content = await file.read(MAX_FILE_BYTES + 1)
        if len(content) > MAX_FILE_BYTES:
            raise HTTPException(status_code=413, detail="حجم فایل نباید بیشتر از ۵ مگابایت باشد")
        rows = _read_xlsx(content)
        return _preview(_validated_rows(rows, user, db, can_manage_team))

    @app.post("/api/v1/devices/import", response_model=DeviceImportResultRead)
    def commit_device_import(
        payload: DeviceImportCommitRequest,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ) -> DeviceImportResultRead:
        checked = _validated_rows(payload.rows, user, db, can_manage_team)
        error_count = sum(bool(row.errors) for row in checked)
        if error_count:
            raise HTTPException(
                status_code=422,
                detail=_preview(checked).model_dump(mode="json"),
            )

        created: list[Device] = []
        for row in checked:
            device = Device(
                tenant_id=user.tenant_id,
                team_id=row.team_id,
                device_code=row.device_code,
                display_name=row.display_name,
                model_name=row.model_name,
                is_simulated=True,
            )
            db.add(device)
            created.append(device)
        try:
            db.flush()
            for row, device in zip(checked, created, strict=True):
                audit(
                    db,
                    user,
                    "device.import",
                    "device",
                    device.id,
                    {
                        "device_code": device.device_code,
                        "source_row": row.source_row,
                        "simulated": True,
                    },
                )
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail="داده‌ها هنگام ثبت تغییر کرده‌اند؛ پیش‌نمایش را دوباره اجرا کنید.",
            ) from exc

        for row, device in zip(checked, created, strict=True):
            row.device_id = device.id
        return DeviceImportResultRead(
            imported_rows=len(created),
            error_rows=0,
            rows=checked,
        )
