from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.main import create_app
from app.maintenance import purge_expired_location_points
from app.models import (
    LocationPoint,
    LocationShift,
    Organization,
    Role,
    Team,
    User,
)
from app.security import hash_password


def test_purge_removes_only_points_past_their_expiry_in_small_batches():
    app = create_app(
        database_url="sqlite://",
        jwt_secret="test-only-secret-at-least-32-bytes-long",
        create_schema=True,
    )
    now = datetime.now(timezone.utc)
    with Session(app.state.engine) as db:
        org = Organization(code="purge", name="Purge test")
        db.add(org)
        db.flush()
        team = Team(tenant_id=org.id, name="Ops")
        user = User(
            tenant_id=org.id,
            login="operator",
            display_name="Operator",
            password_hash=hash_password("test-password-123"),
            role=Role.OPERATOR.value,
        )
        db.add_all([team, user])
        db.flush()
        shift = LocationShift(
            tenant_id=org.id,
            team_id=team.id,
            user_id=user.id,
            consented_at=now - timedelta(hours=1),
            started_at=now - timedelta(hours=1),
        )
        db.add(shift)
        db.flush()
        expired = LocationPoint(
            tenant_id=org.id,
            team_id=team.id,
            user_id=user.id,
            shift_id=shift.id,
            client_point_id="expired-1",
            latitude=52.95,
            longitude=-1.15,
            accuracy_m=10,
            captured_at=now - timedelta(days=2),
            received_at=now - timedelta(days=2),
            expires_at=now - timedelta(seconds=1),
        )
        retained = LocationPoint(
            tenant_id=org.id,
            team_id=team.id,
            user_id=user.id,
            shift_id=shift.id,
            client_point_id="retained-1",
            latitude=52.96,
            longitude=-1.16,
            accuracy_m=12,
            captured_at=now - timedelta(minutes=5),
            received_at=now - timedelta(minutes=5),
            expires_at=now + timedelta(hours=23),
        )
        db.add_all([expired, retained])
        db.commit()
        retained_id = retained.id

    deleted = purge_expired_location_points(app.state.engine, now=now, batch_size=1)
    with Session(app.state.engine) as db:
        remaining = db.query(LocationPoint).all()
        assert deleted == 1
        assert [row.id for row in remaining] == [retained_id]
    app.state.engine.dispose()
