from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.main import create_app
from app.models import (
    AuditLog,
    CallSession,
    Channel,
    Device,
    Organization,
    RefreshSession,
    Role,
    Team,
    User,
    Zone,
)
from app.security import hash_password

SECRET = "test-only-secret-at-least-32-bytes-long"
PASSWORD = "test-password-123"


def _login(client: TestClient, organization: str, login: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/login",
        json={"organization_code": organization, "login": login, "password": PASSWORD},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _seeded_app():
    app = create_app(database_url="sqlite://", jwt_secret=SECRET, create_schema=True)
    with Session(app.state.engine) as db:
        alpha = Organization(code="alpha", name="Alpha")
        bravo = Organization(code="bravo", name="Bravo")
        db.add_all([alpha, bravo])
        db.flush()
        owner = User(
            tenant_id=alpha.id,
            login="owner",
            display_name="Owner",
            password_hash=hash_password(PASSWORD),
            role=Role.OWNER.value,
        )
        operator = User(
            tenant_id=alpha.id,
            login="operator",
            display_name="Operator",
            password_hash=hash_password(PASSWORD),
            role=Role.OPERATOR.value,
        )
        foreign_owner = User(
            tenant_id=bravo.id,
            login="owner",
            display_name="Foreign owner",
            password_hash=hash_password(PASSWORD),
            role=Role.OWNER.value,
        )
        db.add_all([owner, operator, foreign_owner])
        db.flush()
        team = Team(tenant_id=alpha.id, name="Field team")
        zone = Zone(tenant_id=alpha.id, name="Zone 1")
        db.add_all([team, zone])
        db.flush()
        channel = Channel(
            tenant_id=alpha.id,
            zone_id=zone.id,
            team_id=team.id,
            name="Operations",
            channel_code="CH-01",
        )
        device = Device(
            tenant_id=alpha.id,
            team_id=team.id,
            device_code="RADIO-01",
            display_name="Simulated radio",
            is_simulated=True,
        )
        db.add_all([channel, device])
        db.flush()
        call = CallSession(
            tenant_id=alpha.id,
            team_id=team.id,
            room_name="room-alpha",
            kind="group",
            mode="ptt",
            status="active",
            created_by_user_id=owner.id,
        )
        db.add(call)
        db.commit()
        ids = {"owner": owner.id, "operator": operator.id, "foreign_owner": foreign_owner.id}
    return app, ids


def test_admin_overview_is_tenant_scoped_and_heartbeat_updates_presence():
    app, _ = _seeded_app()
    try:
        with TestClient(app) as client:
            owner_headers = _login(client, "alpha", "owner")
            operator_headers = _login(client, "alpha", "operator")
            summary = client.get("/api/v1/admin/overview", headers=owner_headers)
            assert summary.status_code == 200
            assert summary.json()["tenant_id"] == 1
            assert summary.json()["users_total"] == 2
            assert summary.json()["users_active"] == 2
            assert summary.json()["users_online"] == 0
            assert summary.json()["teams_active"] == 1
            assert summary.json()["zones_active"] == 1
            assert summary.json()["channels_active"] == 1
            assert summary.json()["devices_total"] == 1
            assert summary.json()["devices_simulated"] == 1
            assert summary.json()["active_calls"] == 1

            heartbeat = client.post("/api/v1/presence/heartbeat", headers=operator_headers)
            assert heartbeat.status_code == 200
            assert heartbeat.json()["online_window_seconds"] == 90
            updated = client.get("/api/v1/admin/overview", headers=owner_headers)
            assert updated.json()["users_online"] == 1
            users = client.get("/api/v1/users", headers=owner_headers).json()
            operator_row = next(row for row in users if row["login"] == "operator")
            assert operator_row["last_seen_at"].endswith(("Z", "+00:00"))

            operator_summary = client.get("/api/v1/admin/overview", headers=operator_headers)
            assert operator_summary.status_code == 403

            foreign_headers = _login(client, "bravo", "owner")
            foreign_summary = client.get("/api/v1/admin/overview", headers=foreign_headers)
            assert foreign_summary.status_code == 200
            assert foreign_summary.json()["users_total"] == 1
            assert foreign_summary.json()["teams_active"] == 0
            assert foreign_summary.json()["devices_total"] == 0
    finally:
        app.state.engine.dispose()


def test_user_delete_is_audited_soft_deactivation_and_revokes_refresh_tokens():
    app, ids = _seeded_app()
    try:
        with TestClient(app) as client:
            owner_headers = _login(client, "alpha", "owner")
            operator_headers = _login(client, "alpha", "operator")
            operator_login = client.post(
                "/api/v1/auth/login",
                json={"organization_code": "alpha", "login": "operator", "password": PASSWORD},
            )
            refresh_token = operator_login.json()["refresh_token"]

            removed = client.delete(f"/api/v1/users/{ids['operator']}", headers=owner_headers)
            assert removed.status_code == 204
            summary = client.get("/api/v1/admin/overview", headers=owner_headers)
            assert summary.json()["users_active"] == 1
            assert summary.json()["users_disabled"] == 1
            assert summary.json()["users_online"] == 0
            assert client.get("/api/v1/me", headers=operator_headers).status_code == 401
            assert (
                client.post(
                    "/api/v1/auth/refresh", json={"refresh_token": refresh_token}
                ).status_code
                == 401
            )
            assert (
                client.post(
                    "/api/v1/auth/login",
                    json={"organization_code": "alpha", "login": "operator", "password": PASSWORD},
                ).status_code
                == 401
            )
            assert (
                client.delete(
                    f"/api/v1/users/{ids['foreign_owner']}", headers=owner_headers
                ).status_code
                == 404
            )
            assert (
                client.delete(f"/api/v1/users/{ids['owner']}", headers=owner_headers).status_code
                == 403
            )

        with Session(app.state.engine) as db:
            operator = db.get(User, ids["operator"])
            assert operator is not None and operator.status == "disabled"
            assert (
                db.scalar(
                    select(RefreshSession.id).where(
                        RefreshSession.user_id == ids["operator"],
                        RefreshSession.revoked_at.is_not(None),
                    )
                )
                is not None
            )
            assert (
                db.scalar(
                    select(AuditLog.id).where(
                        AuditLog.action == "user.deactivate",
                        AuditLog.resource_id == str(ids["operator"]),
                    )
                )
                is not None
            )
    finally:
        app.state.engine.dispose()
