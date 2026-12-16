from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import create_app
from app.models import (
    LocationPoint,
    Organization,
    Role,
    Team,
    TeamMembership,
    User,
)
from app.security import hash_password


@pytest.fixture()
def location_seeded():
    app = create_app(
        database_url="sqlite://",
        jwt_secret="test-only-secret-at-least-32-bytes-long",
        create_schema=True,
    )
    with Session(app.state.engine) as db:
        org_a = Organization(code="alpha", name="Alpha")
        org_b = Organization(code="bravo", name="Bravo")
        db.add_all([org_a, org_b])
        db.flush()
        ops = Team(tenant_id=org_a.id, name="Ops")
        other = Team(tenant_id=org_a.id, name="Other")
        foreign = Team(tenant_id=org_b.id, name="Foreign")
        db.add_all([ops, other, foreign])
        db.flush()
        users = [
            User(
                tenant_id=org_a.id,
                login="alice",
                display_name="Alice",
                password_hash=hash_password("password-alice-123"),
            ),
            User(
                tenant_id=org_a.id,
                login="bob",
                display_name="Bob",
                password_hash=hash_password("password-bob-123"),
            ),
            User(
                tenant_id=org_a.id,
                login="lead",
                display_name="Lead",
                password_hash=hash_password("password-lead-123"),
                role=Role.TEAM_LEAD.value,
            ),
            User(
                tenant_id=org_a.id,
                login="outsider",
                display_name="Outsider",
                password_hash=hash_password("password-outside-123"),
            ),
            User(
                tenant_id=org_b.id,
                login="foreign",
                display_name="Foreign",
                password_hash=hash_password("password-foreign-123"),
            ),
            User(
                tenant_id=org_a.id,
                login="viewer",
                display_name="Viewer",
                password_hash=hash_password("password-viewer-123"),
                role=Role.VIEWER.value,
            ),
        ]
        db.add_all(users)
        db.flush()
        for user in users[:3]:
            db.add(
                TeamMembership(
                    tenant_id=org_a.id,
                    team_id=ops.id,
                    user_id=user.id,
                    team_role=Role.TEAM_LEAD.value if user.login == "lead" else Role.OPERATOR.value,
                )
            )
        db.add(TeamMembership(tenant_id=org_a.id, team_id=other.id, user_id=users[3].id))
        db.add(TeamMembership(tenant_id=org_b.id, team_id=foreign.id, user_id=users[4].id))
        db.add(TeamMembership(tenant_id=org_a.id, team_id=ops.id, user_id=users[5].id))
        db.commit()
        ids = {user.login: user.id for user in users}
        ids.update(ops=ops.id, other=other.id, foreign=foreign.id)
    yield app, ids
    app.state.engine.dispose()


def _login(client: TestClient, org: str, login: str, password: str):
    response = client.post(
        "/api/v1/auth/login",
        json={"organization_code": org, "login": login, "password": password},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_shift_consent_team_visibility_and_idempotent_location_points(location_seeded):
    app, ids = location_seeded
    with TestClient(app) as client:
        alice = _login(client, "alpha", "alice", "password-alice-123")
        bob = _login(client, "alpha", "bob", "password-bob-123")
        lead = _login(client, "alpha", "lead", "password-lead-123")
        outsider = _login(client, "alpha", "outsider", "password-outside-123")
        foreign = _login(client, "bravo", "foreign", "password-foreign-123")
        viewer = _login(client, "alpha", "viewer", "password-viewer-123")

        assert (
            client.post(
                "/api/v1/locations/shifts",
                headers=alice,
                json={"team_id": ids["ops"], "consent": False},
            ).status_code
            == 400
        )
        assert (
            client.post(
                "/api/v1/locations/shifts",
                headers=alice,
                json={"team_id": ids["other"], "consent": True},
            ).status_code
            == 404
        )
        assert (
            client.post(
                "/api/v1/locations/shifts",
                headers=viewer,
                json={"team_id": ids["ops"], "consent": True},
            ).status_code
            == 403
        )
        shift_a = client.post(
            "/api/v1/locations/shifts", headers=alice, json={"team_id": ids["ops"], "consent": True}
        )
        assert shift_a.status_code == 201, shift_a.text
        restored = client.get("/api/v1/locations/shifts/active", headers=alice)
        assert restored.status_code == 200
        assert restored.json()["id"] == shift_a.json()["id"]
        shift_b = client.post(
            "/api/v1/locations/shifts", headers=bob, json={"team_id": ids["ops"], "consent": True}
        )
        assert shift_b.status_code == 201, shift_b.text
        assert (
            client.post(
                "/api/v1/locations/shifts",
                headers=alice,
                json={"team_id": ids["ops"], "consent": True},
            ).status_code
            == 409
        )

        point_id = str(uuid4())
        payload = {
            "client_point_id": point_id,
            "latitude": 39.95,
            "longitude": 32.85,
            "accuracy_m": 12.5,
            "captured_at": datetime.now(timezone.utc).isoformat(),
        }
        point_a = client.post(
            f"/api/v1/locations/shifts/{shift_a.json()['id']}/points", headers=alice, json=payload
        )
        assert point_a.status_code == 201, point_a.text
        duplicate = client.post(
            f"/api/v1/locations/shifts/{shift_a.json()['id']}/points",
            headers=alice,
            json={**payload, "latitude": 1},
        )
        assert duplicate.status_code == 201
        assert duplicate.json()["id"] == point_a.json()["id"]
        assert duplicate.json()["latitude"] == pytest.approx(39.95)
        assert datetime.fromisoformat(point_a.json()["expires_at"]) - datetime.fromisoformat(
            point_a.json()["received_at"]
        ) == timedelta(hours=24)

        point_b = client.post(
            f"/api/v1/locations/shifts/{shift_b.json()['id']}/points",
            headers=bob,
            json={
                "client_point_id": str(uuid4()),
                "latitude": 40.0,
                "longitude": 51.0,
                "accuracy_m": 8,
                "captured_at": datetime.now(timezone.utc).isoformat(),
            },
        )
        assert point_b.status_code == 201, point_b.text

        for headers in (alice, lead):
            visible = client.get(f"/api/v1/teams/{ids['ops']}/locations", headers=headers)
            assert visible.status_code == 200, visible.text
            assert {item["user_id"] for item in visible.json()} == {ids["alice"], ids["bob"]}
        assert (
            client.get(f"/api/v1/teams/{ids['ops']}/locations", headers=outsider).status_code == 404
        )
        assert (
            client.get(f"/api/v1/teams/{ids['ops']}/locations", headers=foreign).status_code == 404
        )

        ended = client.post(f"/api/v1/locations/shifts/{shift_a.json()['id']}/end", headers=alice)
        assert ended.status_code == 200
        assert ended.json()["ended_at"] is not None
        assert client.get("/api/v1/locations/shifts/active", headers=alice).json() is None
        assert (
            client.post(
                f"/api/v1/locations/shifts/{shift_a.json()['id']}/points",
                headers=alice,
                json=payload,
            ).status_code
            == 409
        )
        visible_after_end = client.get(f"/api/v1/teams/{ids['ops']}/locations", headers=bob)
        assert [item["user_id"] for item in visible_after_end.json()] == [ids["bob"]]


def test_location_expiry_is_enforced_and_invalid_coordinates_are_rejected(location_seeded):
    app, ids = location_seeded
    with TestClient(app) as client:
        alice = _login(client, "alpha", "alice", "password-alice-123")
        shift = client.post(
            "/api/v1/locations/shifts", headers=alice, json={"team_id": ids["ops"], "consent": True}
        ).json()
        bad = client.post(
            f"/api/v1/locations/shifts/{shift['id']}/points",
            headers=alice,
            json={
                "client_point_id": str(uuid4()),
                "latitude": 91,
                "longitude": 0,
                "accuracy_m": 1,
                "captured_at": datetime.now(timezone.utc).isoformat(),
            },
        )
        assert bad.status_code == 422
        old = client.post(
            f"/api/v1/locations/shifts/{shift['id']}/points",
            headers=alice,
            json={
                "client_point_id": str(uuid4()),
                "latitude": 39,
                "longitude": 52,
                "accuracy_m": 20,
                "captured_at": datetime.now(timezone.utc).isoformat(),
            },
        )
        assert old.status_code == 201
        with Session(app.state.engine) as db:
            point = db.get(LocationPoint, old.json()["id"])
            point.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
            db.commit()
        assert client.get(f"/api/v1/teams/{ids['ops']}/locations", headers=alice).json() == []
        with Session(app.state.engine) as db:
            assert db.get(LocationPoint, old.json()["id"]) is None
