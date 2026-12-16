from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from openpyxl import Workbook
from sqlalchemy.orm import Session

from app.main import create_app
from app.models import Device, Organization, Role, Team, TeamMembership, User
from app.security import hash_password


@pytest.fixture()
def import_app():
    app = create_app(
        database_url="sqlite://",
        jwt_secret="test-only-secret-at-least-32-bytes-long",
        create_schema=True,
    )
    with Session(app.state.engine) as db:
        org = Organization(code="alpha", name="Alpha")
        other_org = Organization(code="bravo", name="Bravo")
        db.add_all([org, other_org])
        db.flush()
        owner = User(
            tenant_id=org.id,
            login="owner",
            display_name="Owner",
            password_hash=hash_password("test-owner-password"),
            role=Role.OWNER.value,
        )
        lead = User(
            tenant_id=org.id,
            login="lead",
            display_name="Lead",
            password_hash=hash_password("test-lead-password"),
            role=Role.TEAM_LEAD.value,
        )
        viewer = User(
            tenant_id=org.id,
            login="viewer",
            display_name="Viewer",
            password_hash=hash_password("test-viewer-password"),
            role=Role.VIEWER.value,
        )
        own_team = Team(tenant_id=org.id, name="Ops")
        other_team = Team(tenant_id=org.id, name="Support")
        foreign_team = Team(tenant_id=other_org.id, name="Foreign")
        db.add_all([owner, lead, viewer, own_team, other_team, foreign_team])
        db.flush()
        db.add(
            TeamMembership(
                tenant_id=org.id,
                team_id=own_team.id,
                user_id=lead.id,
                team_role=Role.TEAM_LEAD.value,
            )
        )
        db.add(
            Device(
                tenant_id=org.id,
                team_id=own_team.id,
                device_code="EXISTING-1",
                display_name="Existing radio",
                model_name="RADIO-SIM",
            )
        )
        db.commit()
        ids = {
            "own_team": own_team.id,
            "other_team": other_team.id,
            "foreign_team": foreign_team.id,
        }
    yield app, ids
    app.state.engine.dispose()


def _login(client: TestClient, organization: str, login: str, password: str):
    response = client.post(
        "/api/v1/auth/login",
        json={"organization_code": organization, "login": login, "password": password},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _xlsx(headers, rows) -> bytes:
    workbook = Workbook()
    sheet = workbook.active
    sheet.append(headers)
    for row in rows:
        sheet.append(row)
    output = BytesIO()
    workbook.save(output)
    return output.getvalue()


def test_preview_reports_row_level_errors_and_import_is_atomic(import_app):
    app, ids = import_app
    workbook = _xlsx(
        ["device_code", "display_name", "model_name", "team_id"],
        [
            ["new-1", "Radio one", "PD985G-SIM", ids["own_team"]],
            ["existing-1", "Duplicate in database", "", ids["own_team"]],
            ["duplicate", "First duplicate", "", ids["own_team"]],
            ["DUPLICATE", "Second duplicate", "", ids["own_team"]],
            ["bad-team", "Bad team", "", 99999],
        ],
    )
    with TestClient(app) as client:
        headers = _login(client, "alpha", "owner", "test-owner-password")
        preview = client.post(
            "/api/v1/devices/import/preview",
            headers=headers,
            files={
                "file": (
                    "devices.xlsx",
                    workbook,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
            },
        )
        assert preview.status_code == 200, preview.text
        report = preview.json()
        assert (report["total_rows"], report["valid_rows"], report["error_rows"]) == (5, 2, 3)
        assert report["rows"][1]["errors"]
        assert report["rows"][3]["errors"]
        assert report["rows"][4]["errors"]

        all_rows = [
            {
                key: row[key]
                for key in ("source_row", "device_code", "display_name", "model_name", "team_id")
            }
            for row in report["rows"]
        ]
        rejected = client.post(
            "/api/v1/devices/import",
            headers=headers,
            json={"rows": all_rows},
        )
        assert rejected.status_code == 422
        with Session(app.state.engine) as db:
            assert db.query(Device).filter(Device.device_code == "NEW-1").count() == 0

        valid_rows = [row for row in all_rows if not report["rows"][all_rows.index(row)]["errors"]]
        committed = client.post(
            "/api/v1/devices/import",
            headers=headers,
            json={"rows": valid_rows},
        )
        assert committed.status_code == 200, committed.text
        assert committed.json()["imported_rows"] == 2
        assert all(row["device_id"] for row in committed.json()["rows"])
        with Session(app.state.engine) as db:
            imported = db.query(Device).filter(Device.device_code == "NEW-1").one()
            assert imported.is_simulated is True


def test_team_lead_is_limited_to_assigned_team_and_viewer_is_denied(import_app):
    app, ids = import_app
    workbook = _xlsx(
        ["کد دستگاه", "نام نمایشی", "مدل", "شناسه تیم"],
        [
            ["OWN-1", "Own radio", "RADIO-SIM", ids["own_team"]],
            ["OTHER-1", "Other radio", "RADIO-SIM", ids["other_team"]],
            ["FOREIGN-1", "Foreign radio", "RADIO-SIM", ids["foreign_team"]],
        ],
    )
    with TestClient(app) as client:
        lead_headers = _login(client, "alpha", "lead", "test-lead-password")
        preview = client.post(
            "/api/v1/devices/import/preview",
            headers=lead_headers,
            files={"file": ("devices.xlsx", workbook)},
        )
        assert preview.status_code == 200, preview.text
        report = preview.json()
        assert report["valid_rows"] == 1
        assert report["error_rows"] == 2

        viewer_headers = _login(client, "alpha", "viewer", "test-viewer-password")
        denied = client.post(
            "/api/v1/devices/import/preview",
            headers=viewer_headers,
            files={"file": ("devices.xlsx", workbook)},
        )
        assert denied.status_code == 403


def test_preview_rejects_whitespace_only_required_values(import_app):
    app, _ = import_app
    workbook = _xlsx(
        ["device_code", "display_name"],
        [["   ", "Named row"], ["RADIO-SPACE", "   "]],
    )
    with TestClient(app) as client:
        headers = _login(client, "alpha", "owner", "test-owner-password")
        preview = client.post(
            "/api/v1/devices/import/preview",
            headers=headers,
            files={"file": ("devices.xlsx", workbook)},
        )
        assert preview.status_code == 200, preview.text
        assert preview.json()["valid_rows"] == 0
        assert preview.json()["rows"][0]["errors"]


def test_preview_rejects_oversized_upload(import_app):
    app, _ = import_app
    with TestClient(app) as client:
        headers = _login(client, "alpha", "owner", "test-owner-password")
        oversized = client.post(
            "/api/v1/devices/import/preview",
            headers=headers,
            files={"file": ("devices.xlsx", b"x" * (5 * 1024 * 1024 + 1))},
        )
        assert oversized.status_code == 413


def test_preview_rejects_wrong_extension_and_missing_columns(import_app):
    app, _ = import_app
    with TestClient(app) as client:
        headers = _login(client, "alpha", "owner", "test-owner-password")
        wrong_extension = client.post(
            "/api/v1/devices/import/preview",
            headers=headers,
            files={"file": ("devices.csv", b"device_code,display_name\nA,Alpha")},
        )
        assert wrong_extension.status_code == 415

        missing_columns = client.post(
            "/api/v1/devices/import/preview",
            headers=headers,
            files={"file": ("devices.xlsx", _xlsx(["unknown"], [["value"]]))},
        )
        assert missing_columns.status_code == 422
