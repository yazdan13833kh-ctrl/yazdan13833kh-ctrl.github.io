import os

os.environ.setdefault("JWT_SECRET", "test-only-secret-at-least-32-bytes-long")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import create_app
from app.models import Organization, Role, Team, TeamMembership, User, Zone
from app.security import hash_password


@pytest.fixture()
def seeded():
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
        admin = User(
            tenant_id=org_a.id,
            login="admin",
            display_name="Admin",
            password_hash=hash_password("test-password-123"),
            role=Role.OWNER.value,
        )
        other_admin = User(
            tenant_id=org_b.id,
            login="admin",
            display_name="Other Admin",
            password_hash=hash_password("test-password-456"),
            role=Role.OWNER.value,
        )
        operator = User(
            tenant_id=org_a.id,
            login="field",
            display_name="Field Operator",
            password_hash=hash_password("test-password-789"),
            role=Role.OPERATOR.value,
        )
        db.add_all([admin, other_admin, operator])
        db.commit()
        admin_id, other_admin_id, operator_id = admin.id, other_admin.id, operator.id
    yield app, admin_id, other_admin_id, operator_id
    app.state.engine.dispose()


def login(client: TestClient, org: str, username="admin", password="test-password-123"):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "organization_code": org,
            "login": username,
            "password": password,
        },
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_login_and_me_are_tenant_bound(seeded):
    app, admin_id, _, _ = seeded
    with TestClient(app) as client:
        headers = login(client, "alpha")
        response = client.get("/api/v1/me", headers=headers)
        assert response.status_code == 200
        assert response.json()["id"] == admin_id
        assert response.json()["tenant_id"] == 1
        listed = client.get("/api/v1/users", headers=headers)
        assert listed.status_code == 200
        assert {item["tenant_id"] for item in listed.json()} == {1}
        assert len(listed.json()) == 2
        wrong_tenant = client.post(
            "/api/v1/auth/login",
            json={
                "organization_code": "bravo",
                "login": "admin",
                "password": "test-password-123",
            },
        )
        assert wrong_tenant.status_code == 401


def test_operator_cannot_create_users_or_enumerate_unassigned_teams(seeded):
    app, _, _, _ = seeded
    with TestClient(app) as client:
        headers = login(client, "alpha", "field", "test-password-789")
        created = client.post(
            "/api/v1/users",
            headers=headers,
            json={
                "login": "intruder",
                "display_name": "Intruder",
                "password": "long-password-123",
                "role": "operator",
            },
        )
        assert created.status_code == 403
        assert client.get("/api/v1/teams", headers=headers).json() == []


def test_owner_cannot_cross_tenant_reference_or_list(seeded):
    app, _, other_admin_id, _ = seeded
    with Session(app.state.engine) as db:
        other = db.get(User, other_admin_id)
        other_tenant = other.tenant_id
        foreign_zone = Zone(tenant_id=other_tenant, name="Foreign Zone")
        db.add(foreign_zone)
        db.commit()
        foreign_zone_id = foreign_zone.id
    with TestClient(app) as client:
        headers = login(client, "alpha")
        response = client.post(
            "/api/v1/channels",
            headers=headers,
            json={"zone_id": foreign_zone_id, "name": "Should not exist", "channel_code": "X-01"},
        )
        assert response.status_code == 404
        assert client.get("/api/v1/zones", headers=headers).json() == []


def test_admin_changes_are_audited_and_password_is_not_returned(seeded):
    app, _, _, _ = seeded
    with TestClient(app) as client:
        headers = login(client, "alpha")
        response = client.post(
            "/api/v1/users",
            headers=headers,
            json={
                "login": "new.operator",
                "display_name": "New Operator",
                "password": "a-long-enough-password",
                "role": "operator",
            },
        )
        assert response.status_code == 201, response.text
        assert "password" not in response.json()
        assert "password_hash" not in response.json()
        logs = client.get("/api/v1/audit-logs", headers=headers)
        assert logs.status_code == 200
        assert any(item["action"] == "user.create" for item in logs.json())


def test_short_password_and_role_escalation_rejected(seeded):
    app, _, _, _ = seeded
    with TestClient(app) as client:
        headers = login(client, "alpha")
        short = client.post(
            "/api/v1/users",
            headers=headers,
            json={"login": "short", "display_name": "Short", "password": "bad", "role": "operator"},
        )
        assert short.status_code == 422
        owner_escalation = client.post(
            "/api/v1/users",
            headers=headers,
            json={
                "login": "new.owner",
                "display_name": "New Owner",
                "password": "a-long-enough-password",
                "role": "owner",
            },
        )
        assert owner_escalation.status_code == 422


def test_refresh_rotates_and_reuse_revokes_token_family(seeded):
    app, _, _, _ = seeded
    with TestClient(app) as client:
        initial = client.post(
            "/api/v1/auth/login",
            json={"organization_code": "alpha", "login": "admin", "password": "test-password-123"},
        ).json()
        rotated = client.post(
            "/api/v1/auth/refresh", json={"refresh_token": initial["refresh_token"]}
        )
        assert rotated.status_code == 200
        current = rotated.json()
        assert current["refresh_token"] != initial["refresh_token"]

        replay = client.post(
            "/api/v1/auth/refresh", json={"refresh_token": initial["refresh_token"]}
        )
        assert replay.status_code == 401
        replay_family = client.post(
            "/api/v1/auth/refresh", json={"refresh_token": current["refresh_token"]}
        )
        assert replay_family.status_code == 401


def test_logout_revokes_only_the_presented_refresh_token(seeded):
    app, _, _, _ = seeded
    with TestClient(app) as client:
        tokens = client.post(
            "/api/v1/auth/login",
            json={"organization_code": "alpha", "login": "admin", "password": "test-password-123"},
        ).json()
        headers = {"Authorization": f"Bearer {tokens['access_token']}"}
        logged_out = client.post(
            "/api/v1/auth/logout", headers=headers, json={"refresh_token": tokens["refresh_token"]}
        )
        assert logged_out.status_code == 204
        denied = client.post(
            "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
        )
        assert denied.status_code == 401


def test_admin_can_disable_user_and_disabled_user_cannot_log_in(seeded):
    app, _, _, operator_id = seeded
    with TestClient(app) as client:
        headers = login(client, "alpha")
        changed = client.patch(
            f"/api/v1/users/{operator_id}",
            headers=headers,
            json={"display_name": "Shift Operator", "status": "disabled"},
        )
        assert changed.status_code == 200, changed.text
        assert changed.json()["status"] == "disabled"
        denied = client.post(
            "/api/v1/auth/login",
            json={"organization_code": "alpha", "login": "field", "password": "test-password-789"},
        )
        assert denied.status_code == 401
        log = client.get("/api/v1/audit-logs", headers=headers)
        assert any(item["action"] == "user.update" for item in log.json())


def test_team_lead_can_manage_only_assigned_team_members(seeded):
    app, _, _, operator_id = seeded
    with Session(app.state.engine) as db:
        tenant_id = db.get(User, operator_id).tenant_id
        target = User(
            tenant_id=tenant_id,
            login="new.field",
            display_name="New Field",
            password_hash=hash_password("test-password-999"),
            role=Role.OPERATOR.value,
        )
        other_team = Team(tenant_id=tenant_id, name="Other Team")
        db.add_all([target, other_team])
        db.flush()
        team = Team(tenant_id=tenant_id, name="Alpha Team")
        db.add(team)
        db.flush()
        db.add(
            TeamMembership(
                tenant_id=tenant_id,
                team_id=team.id,
                user_id=operator_id,
                team_role=Role.TEAM_LEAD.value,
            )
        )
        db.commit()
        target_id, team_id, other_team_id = target.id, team.id, other_team.id

    with TestClient(app) as client:
        headers = login(client, "alpha", "field", "test-password-789")
        added = client.post(
            f"/api/v1/teams/{team_id}/members",
            params={"target_user_id": target_id, "team_role": "operator"},
            headers=headers,
        )
        assert added.status_code == 204
        denied = client.post(
            f"/api/v1/teams/{other_team_id}/members",
            params={"target_user_id": target_id, "team_role": "operator"},
            headers=headers,
        )
        assert denied.status_code == 403
        escalation = client.post(
            f"/api/v1/teams/{team_id}/members",
            params={"target_user_id": target_id, "team_role": "team_lead"},
            headers=headers,
        )
        assert escalation.status_code == 422
        roster = client.get(f"/api/v1/teams/{team_id}/members", headers=headers)
        assert roster.status_code == 200
        assert {member["user_id"] for member in roster.json()} == {operator_id, target_id}
        candidates = client.get(
            f"/api/v1/teams/{team_id}/eligible-users", params={"q": "admin"}, headers=headers
        )
        assert candidates.status_code == 200
        assert all("password_hash" not in candidate for candidate in candidates.json())


def test_catalog_crud_and_soft_disable_is_scoped(seeded):
    app, _, _, operator_id = seeded
    with Session(app.state.engine) as db:
        tenant_id = db.get(User, operator_id).tenant_id
        team = Team(tenant_id=tenant_id, name="Operations")
        db.add(team)
        db.flush()
        db.add(
            TeamMembership(
                tenant_id=tenant_id,
                team_id=team.id,
                user_id=operator_id,
                team_role=Role.OPERATOR.value,
            )
        )
        team_id = team.id
        db.commit()
    with TestClient(app) as client:
        admin_headers = login(client, "alpha")
        team_updated = client.patch(
            f"/api/v1/teams/{team_id}", headers=admin_headers, json={"name": "Operations North"}
        )
        assert team_updated.status_code == 200
        zone = client.post("/api/v1/zones", headers=admin_headers, json={"name": "ZONE 01"})
        assert zone.status_code == 201
        channel = client.post(
            "/api/v1/channels",
            headers=admin_headers,
            json={
                "zone_id": zone.json()["id"],
                "team_id": team_id,
                "name": "Operations",
                "channel_code": "ch-01",
            },
        )
        assert channel.status_code == 201
        operator_headers = login(client, "alpha", "field", "test-password-789")
        assert len(client.get("/api/v1/teams", headers=operator_headers).json()) == 1
        assert len(client.get("/api/v1/channels", headers=operator_headers).json()) == 1
        assert len(client.get("/api/v1/zones", headers=operator_headers).json()) == 1
        changed = client.patch(
            f"/api/v1/channels/{channel.json()['id']}",
            headers=admin_headers,
            json={"status": "disabled"},
        )
        assert changed.status_code == 200
        assert client.get("/api/v1/channels", headers=operator_headers).json() == []
        assert client.get("/api/v1/zones", headers=operator_headers).json() == []


def test_organization_settings_are_owner_only_and_audited(seeded):
    app, _, _, _ = seeded
    with TestClient(app) as client:
        operator_headers = login(client, "alpha", "field", "test-password-789")
        denied = client.patch(
            "/api/v1/organization", headers=operator_headers, json={"name": "Should Not Change"}
        )
        assert denied.status_code == 403

        owner_headers = login(client, "alpha")
        changed = client.patch(
            "/api/v1/organization",
            headers=owner_headers,
            json={"code": "alpha-new", "name": "Alpha Operations"},
        )
        assert changed.status_code == 200
        assert changed.json()["code"] == "alpha-new"
        assert (
            client.get("/api/v1/organization", headers=owner_headers).json()["name"]
            == "Alpha Operations"
        )
        old_code = client.post(
            "/api/v1/auth/login",
            json={"organization_code": "alpha", "login": "admin", "password": "test-password-123"},
        )
        new_code = client.post(
            "/api/v1/auth/login",
            json={
                "organization_code": "alpha-new",
                "login": "admin",
                "password": "test-password-123",
            },
        )
        assert old_code.status_code == 401
        assert new_code.status_code == 200
        logs = client.get("/api/v1/audit-logs", headers=owner_headers)
        assert any(item["action"] == "organization.update" for item in logs.json())
