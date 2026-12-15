from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.chat import purge_expired_voice_messages
from app.main import create_app
from app.models import (
    Channel,
    Message,
    Organization,
    Role,
    Team,
    TeamMembership,
    User,
    Zone,
)
from app.security import hash_password


@pytest.fixture()
def chat_seeded(tmp_path, monkeypatch):
    media_dir = tmp_path / "private-media"
    monkeypatch.setenv("CHAT_MEDIA_DIR", str(media_dir))
    app = create_app(
        database_url="sqlite://",
        jwt_secret="test-only-secret-at-least-32-bytes-long",
        create_schema=True,
    )
    with Session(app.state.engine) as db:
        org = Organization(code="alpha", name="Alpha")
        foreign_org = Organization(code="bravo", name="Bravo")
        db.add_all([org, foreign_org])
        db.flush()
        owner = User(
            tenant_id=org.id,
            login="owner",
            display_name="مالک",
            password_hash=hash_password("test-password-owner"),
            role=Role.OWNER.value,
        )
        lead = User(
            tenant_id=org.id,
            login="lead",
            display_name="سرپرست",
            password_hash=hash_password("test-password-lead"),
            role=Role.TEAM_LEAD.value,
        )
        operator = User(
            tenant_id=org.id,
            login="operator",
            display_name="اپراتور",
            password_hash=hash_password("test-password-operator"),
            role=Role.OPERATOR.value,
        )
        peer = User(
            tenant_id=org.id,
            login="peer",
            display_name="هم‌تیمی دیگر",
            password_hash=hash_password("test-password-peer"),
            role=Role.OPERATOR.value,
        )
        outsider = User(
            tenant_id=org.id,
            login="outsider",
            display_name="بیرون تیم",
            password_hash=hash_password("test-password-outsider"),
            role=Role.OPERATOR.value,
        )
        foreign = User(
            tenant_id=foreign_org.id,
            login="foreign",
            display_name="سازمان دیگر",
            password_hash=hash_password("test-password-foreign"),
            role=Role.OPERATOR.value,
        )
        team = Team(tenant_id=org.id, name="عملیات")
        zone = Zone(tenant_id=org.id, name="زون ۱")
        db.add_all([owner, lead, operator, peer, outsider, foreign, team, zone])
        db.flush()
        db.add_all(
            [
                TeamMembership(
                    tenant_id=org.id, team_id=team.id, user_id=lead.id, team_role="team_lead"
                ),
                TeamMembership(
                    tenant_id=org.id, team_id=team.id, user_id=operator.id, team_role="operator"
                ),
                TeamMembership(
                    tenant_id=org.id, team_id=team.id, user_id=peer.id, team_role="operator"
                ),
            ]
        )
        channel = Channel(
            tenant_id=org.id,
            zone_id=zone.id,
            team_id=team.id,
            name="عملیاتی",
            channel_code="CH-01",
        )
        db.add(channel)
        db.commit()
        ids = {
            "owner": owner.id,
            "lead": lead.id,
            "operator": operator.id,
            "peer": peer.id,
            "outsider": outsider.id,
            "foreign": foreign.id,
            "channel": channel.id,
        }
    yield app, ids, media_dir
    app.state.engine.dispose()


def _login(client: TestClient, org: str, login_name: str, password: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/login",
        json={"organization_code": org, "login": login_name, "password": password},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_direct_chat_is_idempotent_and_records_delivery_and_read_receipts(chat_seeded):
    app, ids, _ = chat_seeded
    with TestClient(app) as client:
        lead_headers = _login(client, "alpha", "lead", "test-password-lead")
        operator_headers = _login(client, "alpha", "operator", "test-password-operator")
        created = client.post(
            "/api/v1/chat/conversations",
            headers=lead_headers,
            json={"kind": "direct", "member_user_ids": [ids["operator"]]},
        )
        assert created.status_code == 201, created.text
        conversation_key = created.json()["key"]
        duplicate = client.post(
            "/api/v1/chat/conversations",
            headers=lead_headers,
            json={"kind": "direct", "member_user_ids": [ids["operator"]]},
        )
        assert duplicate.status_code == 201
        assert duplicate.json()["key"] == conversation_key

        message_id = str(uuid4())
        payload = {"client_message_id": message_id, "body": "وضعیت امن است"}
        sent = client.post(
            f"/api/v1/chat/conversations/{conversation_key}/messages",
            headers=lead_headers,
            json=payload,
        )
        assert sent.status_code == 200, sent.text
        resent = client.post(
            f"/api/v1/chat/conversations/{conversation_key}/messages",
            headers=lead_headers,
            json=payload,
        )
        assert resent.status_code == 200
        assert resent.json()["id"] == sent.json()["id"]

        received = client.get(
            f"/api/v1/chat/conversations/{conversation_key}/messages", headers=operator_headers
        )
        assert received.status_code == 200
        assert received.json()[0]["body"] == "وضعیت امن است"
        assert received.json()[0]["delivered_count"] == 1
        marked = client.post(
            f"/api/v1/chat/messages/{sent.json()['id']}/read", headers=operator_headers
        )
        assert marked.status_code == 204
        latest = client.get(
            f"/api/v1/chat/conversations/{conversation_key}/messages", headers=lead_headers
        )
        assert latest.json()[0]["read_count"] == 1
        with Session(app.state.engine) as db:
            assert len(list(db.scalars(select(Message)))) == 1


def test_group_chat_requires_and_lists_shared_team_members(chat_seeded):
    app, ids, _ = chat_seeded
    with TestClient(app) as client:
        lead_headers = _login(client, "alpha", "lead", "test-password-lead")
        created = client.post(
            "/api/v1/chat/conversations",
            headers=lead_headers,
            json={
                "kind": "group",
                "title": "تیم عملیات",
                "member_user_ids": [ids["operator"], ids["peer"]],
            },
        )
        assert created.status_code == 201, created.text
        assert created.json()["kind"] == "group"
        assert len(created.json()["member_user_ids"]) == 3
        assert any(
            conversation["key"] == created.json()["key"]
            for conversation in client.get(
                "/api/v1/chat/conversations", headers=lead_headers
            ).json()
        )


def test_channel_chat_and_membership_boundaries(chat_seeded):
    app, ids, _ = chat_seeded
    with TestClient(app) as client:
        lead_headers = _login(client, "alpha", "lead", "test-password-lead")
        outsider_headers = _login(client, "alpha", "outsider", "test-password-outsider")
        foreign_headers = _login(client, "bravo", "foreign", "test-password-foreign")
        channel_key = f"channel-{ids['channel']}"
        channels = client.get("/api/v1/chat/conversations", headers=lead_headers)
        assert channels.status_code == 200
        assert any(
            item["key"] == channel_key and item["kind"] == "channel" for item in channels.json()
        )
        sent = client.post(
            f"/api/v1/chat/conversations/{channel_key}/messages",
            headers=lead_headers,
            json={"client_message_id": str(uuid4()), "body": "آماده‌باش"},
        )
        assert sent.status_code == 200
        assert (
            client.get(
                f"/api/v1/chat/conversations/{channel_key}/messages", headers=outsider_headers
            ).status_code
            == 404
        )
        assert (
            client.get(
                f"/api/v1/chat/conversations/{channel_key}/messages", headers=foreign_headers
            ).status_code
            == 404
        )
        denied = client.post(
            "/api/v1/chat/conversations",
            headers=lead_headers,
            json={"kind": "direct", "member_user_ids": [ids["outsider"]]},
        )
        assert denied.status_code == 403


def test_voice_message_requires_member_and_expires_after_thirty_days(chat_seeded):
    app, ids, media_dir = chat_seeded
    with TestClient(app) as client:
        lead_headers = _login(client, "alpha", "lead", "test-password-lead")
        operator_headers = _login(client, "alpha", "operator", "test-password-operator")
        outsider_headers = _login(client, "alpha", "outsider", "test-password-outsider")
        created = client.post(
            "/api/v1/chat/conversations",
            headers=lead_headers,
            json={"kind": "direct", "member_user_ids": [ids["operator"]]},
        )
        key = created.json()["key"]
        uploaded = client.post(
            f"/api/v1/chat/conversations/{key}/voice",
            headers=lead_headers,
            data={"client_message_id": str(uuid4()), "duration_seconds": "4"},
            files={"upload": ("voice.m4a", b"fake-audio-data", "audio/mp4")},
        )
        assert uploaded.status_code == 200, uploaded.text
        message = uploaded.json()
        assert message["kind"] == "voice"
        assert message["voice_available"] is True
        expiry = datetime.fromisoformat(message["expires_at"])
        created_at = datetime.fromisoformat(message["created_at"])
        assert abs((expiry - created_at).total_seconds() - 30 * 86400) < 2
        media = client.get(f"/api/v1/chat/messages/{message['id']}/voice", headers=operator_headers)
        assert media.status_code == 200
        assert media.content == b"fake-audio-data"
        denied = client.get(
            f"/api/v1/chat/messages/{message['id']}/voice", headers=outsider_headers
        )
        assert denied.status_code == 404
        with Session(app.state.engine) as db:
            row = db.get(Message, message["id"])
            row.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
            db.commit()
            assert purge_expired_voice_messages(db, media_dir) == 1
            assert row.voice_storage_key is None
        expired = client.get(
            f"/api/v1/chat/messages/{message['id']}/voice", headers=operator_headers
        )
        assert expired.status_code == 410
        assert len(list(media_dir.iterdir())) == 0


def test_voice_duration_mime_and_payload_limits(chat_seeded):
    app, ids, _ = chat_seeded
    with TestClient(app) as client:
        lead_headers = _login(client, "alpha", "lead", "test-password-lead")
        created = client.post(
            "/api/v1/chat/conversations",
            headers=lead_headers,
            json={"kind": "direct", "member_user_ids": [ids["operator"]]},
        )
        key = created.json()["key"]
        too_long = client.post(
            f"/api/v1/chat/conversations/{key}/voice",
            headers=lead_headers,
            data={"client_message_id": str(uuid4()), "duration_seconds": "61"},
            files={"upload": ("voice.bin", b"audio", "application/octet-stream")},
        )
        assert too_long.status_code == 422
        bad_mime = client.post(
            f"/api/v1/chat/conversations/{key}/voice",
            headers=lead_headers,
            data={"client_message_id": str(uuid4()), "duration_seconds": "2"},
            files={"upload": ("voice.bin", b"audio", "application/octet-stream")},
        )
        assert bad_mime.status_code == 415
