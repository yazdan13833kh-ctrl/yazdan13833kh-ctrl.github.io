from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Callable

from fastapi import Depends, FastAPI, HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .models import LocationPoint, LocationShift, Role, Team, TeamMembership, User
from .schemas import (
    LocationPointCreate,
    LocationPointRead,
    LocationShiftCreate,
    LocationShiftRead,
)

RETENTION = timedelta(hours=24)


def _utc(value: datetime) -> datetime:
    return (
        value.replace(tzinfo=timezone.utc)
        if value.tzinfo is None
        else value.astimezone(timezone.utc)
    )


def _point_read(point: LocationPoint, display_name: str) -> dict:
    return {
        "id": point.id,
        "team_id": point.team_id,
        "user_id": point.user_id,
        "display_name": display_name,
        "latitude": point.latitude,
        "longitude": point.longitude,
        "accuracy_m": point.accuracy_m,
        "captured_at": _utc(point.captured_at),
        "received_at": _utc(point.received_at),
        "expires_at": _utc(point.expires_at),
    }


def _shift_read(shift: LocationShift) -> dict:
    return {
        "id": shift.id,
        "team_id": shift.team_id,
        "started_at": _utc(shift.started_at),
        "ended_at": _utc(shift.ended_at) if shift.ended_at is not None else None,
        "consented_at": _utc(shift.consented_at),
    }


def register_location_routes(
    app: FastAPI,
    get_db: Callable,
    current_user: Callable,
    audit: Callable,
) -> None:
    @app.post("/api/v1/locations/shifts", response_model=LocationShiftRead, status_code=201)
    def start_location_shift(
        payload: LocationShiftCreate,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        if not payload.consent:
            raise HTTPException(
                status_code=400, detail="برای شروع اشتراک موقعیت، رضایت صریح لازم است"
            )
        if user.role == Role.VIEWER.value:
            raise HTTPException(status_code=403, detail="نقش فقط‌خواندنی اجازه ارسال موقعیت ندارد")
        membership = db.scalar(
            select(TeamMembership.id)
            .join(Team, Team.id == TeamMembership.team_id)
            .where(
                TeamMembership.tenant_id == user.tenant_id,
                TeamMembership.team_id == payload.team_id,
                TeamMembership.user_id == user.id,
                Team.status == "active",
            )
        )
        if membership is None:
            raise HTTPException(status_code=404, detail="عضویت فعال در این تیم یافت نشد")
        active = db.scalar(
            select(LocationShift.id).where(
                LocationShift.tenant_id == user.tenant_id,
                LocationShift.user_id == user.id,
                LocationShift.ended_at.is_(None),
            )
        )
        if active is not None:
            raise HTTPException(
                status_code=409, detail="یک شیفت مکانی فعال دارید؛ ابتدا آن را پایان دهید"
            )
        now = datetime.now(timezone.utc)
        shift = LocationShift(
            tenant_id=user.tenant_id,
            team_id=payload.team_id,
            user_id=user.id,
            consented_at=now,
            started_at=now,
        )
        db.add(shift)
        audit(
            db, user, "location.shift.start", "location_shift", None, {"team_id": payload.team_id}
        )
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=409, detail="یک شیفت مکانی فعال دارید؛ ابتدا آن را پایان دهید"
            )
        db.refresh(shift)
        return _shift_read(shift)

    @app.get("/api/v1/locations/shifts/active", response_model=LocationShiftRead | None)
    def get_active_location_shift(
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        shift = db.scalar(
            select(LocationShift).where(
                LocationShift.tenant_id == user.tenant_id,
                LocationShift.user_id == user.id,
                LocationShift.ended_at.is_(None),
            )
        )
        if shift is None:
            return None
        membership = db.scalar(
            select(TeamMembership.id)
            .join(Team, Team.id == TeamMembership.team_id)
            .where(
                TeamMembership.tenant_id == user.tenant_id,
                TeamMembership.team_id == shift.team_id,
                TeamMembership.user_id == user.id,
                Team.status == "active",
            )
        )
        if membership is None:
            shift.ended_at = datetime.now(timezone.utc)
            db.commit()
            return None
        return _shift_read(shift)

    @app.post(
        "/api/v1/locations/shifts/{shift_id}/points",
        response_model=LocationPointRead,
        status_code=201,
    )
    def submit_location_point(
        shift_id: int,
        payload: LocationPointCreate,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        now = datetime.now(timezone.utc)
        db.query(LocationPoint).filter(
            LocationPoint.tenant_id == user.tenant_id,
            LocationPoint.expires_at <= now,
        ).delete(synchronize_session=False)
        shift = db.scalar(
            select(LocationShift).where(
                LocationShift.id == shift_id,
                LocationShift.tenant_id == user.tenant_id,
                LocationShift.user_id == user.id,
            )
        )
        if shift is None:
            raise HTTPException(status_code=404, detail="شیفت مکانی یافت نشد")
        if shift.ended_at is not None:
            raise HTTPException(
                status_code=409, detail="شیفت پایان یافته و دریافت موقعیت متوقف شده است"
            )
        target_team_member = db.scalar(
            select(TeamMembership.id)
            .join(Team, Team.id == TeamMembership.team_id)
            .where(
                TeamMembership.tenant_id == user.tenant_id,
                TeamMembership.team_id == shift.team_id,
                TeamMembership.user_id == user.id,
                Team.status == "active",
            )
        )
        if target_team_member is None:
            shift.ended_at = now
            db.commit()
            raise HTTPException(
                status_code=403, detail="عضویت تیم پایان یافته؛ اشتراک موقعیت متوقف شد"
            )
        captured_at = payload.captured_at
        if captured_at.tzinfo is None:
            raise HTTPException(
                status_code=422, detail="زمان ثبت موقعیت باید منطقه زمانی داشته باشد"
            )
        captured_at = _utc(captured_at)
        if captured_at > now + timedelta(minutes=5) or captured_at < _utc(shift.started_at):
            raise HTTPException(status_code=422, detail="زمان ثبت موقعیت با بازه شیفت سازگار نیست")
        existing = db.scalar(
            select(LocationPoint).where(
                LocationPoint.tenant_id == user.tenant_id,
                LocationPoint.user_id == user.id,
                LocationPoint.client_point_id == str(payload.client_point_id),
            )
        )
        if existing is not None:
            db.commit()
            return _point_read(existing, user.display_name)
        point = LocationPoint(
            tenant_id=user.tenant_id,
            team_id=shift.team_id,
            user_id=user.id,
            shift_id=shift.id,
            client_point_id=str(payload.client_point_id),
            latitude=payload.latitude,
            longitude=payload.longitude,
            accuracy_m=payload.accuracy_m,
            captured_at=captured_at,
            received_at=now,
            expires_at=now + RETENTION,
        )
        db.add(point)
        audit(db, user, "location.point.submit", "location_shift", shift.id)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            duplicate = db.scalar(
                select(LocationPoint).where(
                    LocationPoint.tenant_id == user.tenant_id,
                    LocationPoint.user_id == user.id,
                    LocationPoint.client_point_id == str(payload.client_point_id),
                )
            )
            if duplicate is None:
                raise HTTPException(
                    status_code=409, detail="ارسال همزمان نقطه ناموفق بود؛ دوباره تلاش کنید"
                )
            return _point_read(duplicate, user.display_name)
        db.refresh(point)
        return _point_read(point, user.display_name)

    @app.post("/api/v1/locations/shifts/{shift_id}/end", response_model=LocationShiftRead)
    def end_location_shift(
        shift_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        shift = db.scalar(
            select(LocationShift).where(
                LocationShift.id == shift_id,
                LocationShift.tenant_id == user.tenant_id,
                LocationShift.user_id == user.id,
            )
        )
        if shift is None:
            raise HTTPException(status_code=404, detail="شیفت مکانی یافت نشد")
        if shift.ended_at is None:
            shift.ended_at = datetime.now(timezone.utc)
            audit(db, user, "location.shift.end", "location_shift", shift.id)
            db.commit()
            db.refresh(shift)
        return _shift_read(shift)

    @app.get("/api/v1/teams/{team_id}/locations", response_model=list[LocationPointRead])
    def get_team_locations(
        team_id: int,
        user: User = Depends(current_user),
        db: Session = Depends(get_db),
    ):
        now = datetime.now(timezone.utc)
        db.query(LocationPoint).filter(
            LocationPoint.tenant_id == user.tenant_id,
            LocationPoint.expires_at <= now,
        ).delete(synchronize_session=False)
        team_membership = db.scalar(
            select(TeamMembership.id)
            .join(Team, Team.id == TeamMembership.team_id)
            .where(
                TeamMembership.tenant_id == user.tenant_id,
                TeamMembership.team_id == team_id,
                TeamMembership.user_id == user.id,
                Team.status == "active",
            )
        )
        if team_membership is None:
            raise HTTPException(status_code=404, detail="تیم یا عضویت مجاز یافت نشد")

        ranked = (
            select(
                LocationPoint.id.label("point_id"),
                func.row_number()
                .over(
                    partition_by=LocationPoint.shift_id,
                    order_by=(LocationPoint.captured_at.desc(), LocationPoint.id.desc()),
                )
                .label("position"),
            )
            .join(LocationShift, LocationShift.id == LocationPoint.shift_id)
            .where(
                LocationPoint.tenant_id == user.tenant_id,
                LocationPoint.team_id == team_id,
                LocationPoint.expires_at > now,
                LocationShift.ended_at.is_(None),
            )
            .subquery()
        )
        rows = db.execute(
            select(LocationPoint, User.display_name)
            .join(ranked, ranked.c.point_id == LocationPoint.id)
            .join(User, User.id == LocationPoint.user_id)
            .join(
                TeamMembership,
                (TeamMembership.user_id == LocationPoint.user_id)
                & (TeamMembership.team_id == team_id)
                & (TeamMembership.tenant_id == user.tenant_id),
            )
            .where(
                ranked.c.position == 1,
                User.status == "active",
            )
            .order_by(LocationPoint.captured_at.desc())
            .limit(500)
        ).all()
        audit(db, user, "location.team.read", "team", team_id, {"visible_count": len(rows)})
        db.commit()
        return [_point_read(point, display_name) for point, display_name in rows]
