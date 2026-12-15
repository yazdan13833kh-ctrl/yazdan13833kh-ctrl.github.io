import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import create_app
from app.models import Device, Organization, Role, Team, TeamMembership, User
from app.security import hash_password


@pytest.fixture()
def device_seeded():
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
        db.add_all([admin, other_admin])
        db.commit()
        admin_id, other_admin_id = admin.id, other_admin.id
    yield app, admin_id, other_admin_id
    app.state.engine.dispose()


def _login(
    client: TestClient,
    org: str,
    username: str = "admin",
    password: str = "test-password-123",
):
    response = client.post(
        "/api/v1/auth/login",
        json={"organization_code": org, "login": username, "password": password},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_owner_device_crud_is_tenant_scoped_and_simulated(device_seeded):
    app, _, other_admin_id = device_seeded
    with Session(app.state.engine) as db:
        org = db.get(Organization, 1)
        team = Team(tenant_id=org.id, name="Ops")
        other_owner = db.get(User, other_admin_id)
        foreign_device = Device(
            tenant_id=other_owner.tenant_id,
            device_code="FOREIGN-1",
            display_name="Foreign Radio",
            model_name="RADIO-SIM",
        )
        db.add_all([team, foreign_device])
        db.commit()
        team_id, foreign_device_id = team.id, foreign_device.id

    with TestClient(app) as client:
        headers = _login(client, "alpha")
        created = client.post(
            "/api/v1/devices",
            headers=headers,
            json={
                "device_code": "  radio-001 ",
                "display_name": "رادیوی گشت",
                "model_name": "PD985G-SIM",
                "team_id": team_id,
            },
        )
        assert created.status_code == 201, created.text
        row = created.json()
        assert row["device_code"] == "RADIO-001"
        assert row["is_simulated"] is True
        assert row["team_id"] == team_id

        duplicate = client.post(
            "/api/v1/devices",
            headers=headers,
            json={"device_code": "radio-001", "display_name": "Duplicate"},
        )
        assert duplicate.status_code == 409

        listed = client.get("/api/v1/devices?q=radio", headers=headers)
        assert [item["id"] for item in listed.json()] == [row["id"]]
        assert (
            client.patch(
                f"/api/v1/devices/{row['id']}",
                headers=headers,
                json={"status": "disabled"},
            ).json()["status"]
            == "disabled"
        )
        assert client.get("/api/v1/devices", headers=headers).json()[0]["status"] == "disabled"
        assert (
            client.patch(
                f"/api/v1/devices/{foreign_device_id}",
                headers=headers,
                json={"display_name": "Cross tenant"},
            ).status_code
            == 404
        )


def test_team_lead_can_manage_only_devices_of_assigned_team(device_seeded):
    app, _, _ = device_seeded
    with Session(app.state.engine) as db:
        org = db.get(Organization, 1)
        lead = User(
            tenant_id=org.id,
            login="lead",
            display_name="Team Lead",
            password_hash=hash_password("test-password-lead"),
            role=Role.TEAM_LEAD.value,
        )
        own_team = Team(tenant_id=org.id, name="Assigned")
        other_team = Team(tenant_id=org.id, name="Unassigned")
        db.add_all([lead, own_team, other_team])
        db.flush()
        db.add(
            TeamMembership(
                tenant_id=org.id,
                team_id=own_team.id,
                user_id=lead.id,
                team_role=Role.TEAM_LEAD.value,
            )
        )
        own_device = Device(
            tenant_id=org.id,
            team_id=own_team.id,
            device_code="OWN-1",
            display_name="Own Radio",
            model_name="RADIO-SIM",
        )
        other_device = Device(
            tenant_id=org.id,
            team_id=other_team.id,
            device_code="OTHER-1",
            display_name="Other Radio",
            model_name="RADIO-SIM",
        )
        db.add_all([own_device, other_device])
        db.commit()
        own_team_id, other_team_id = own_team.id, other_team.id
        other_device_id = other_device.id

    with TestClient(app) as client:
        headers = _login(client, "alpha", "lead", "test-password-lead")
        assert [
            d["device_code"] for d in client.get("/api/v1/devices", headers=headers).json()
        ] == ["OWN-1"]
        created = client.post(
            "/api/v1/devices",
            headers=headers,
            json={
                "device_code": "OWN-2",
                "display_name": "Second Radio",
                "team_id": own_team_id,
            },
        )
        assert created.status_code == 201
        assert (
            client.post(
                "/api/v1/devices",
                headers=headers,
                json={"device_code": "NO-TEAM", "display_name": "No Team"},
            ).status_code
            == 403
        )
        assert (
            client.post(
                "/api/v1/devices",
                headers=headers,
                json={
                    "device_code": "OTHER-2",
                    "display_name": "Other Team",
                    "team_id": other_team_id,
                },
            ).status_code
            == 403
        )
        assert (
            client.patch(
                f"/api/v1/devices/{other_device_id}",
                headers=headers,
                json={"status": "disabled"},
            ).status_code
            == 403
        )
