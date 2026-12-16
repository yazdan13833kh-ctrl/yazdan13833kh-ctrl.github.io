import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import create_app
from app.models import Organization, Role, Team, TeamMembership, User
from app.security import hash_password


@pytest.fixture()
def call_seeded():
    app = create_app(
        database_url="sqlite://",
        jwt_secret="test-only-secret-at-least-32-bytes-long",
        livekit_url="wss://media.example.test",
        livekit_api_key="test-api-key",
        livekit_api_secret="test-livekit-secret-at-least-32-bytes",
        create_schema=True,
    )
    updates: list[tuple[str, str, bool]] = []
    removals: list[tuple[str, str]] = []

    async def update_permission(room: str, identity: str, can_publish: bool) -> None:
        updates.append((room, identity, can_publish))

    async def remove_participant(room: str, identity: str) -> None:
        removals.append((room, identity))

    app.state.livekit_permission_updater = update_permission
    app.state.livekit_participant_remover = remove_participant
    with Session(app.state.engine) as db:
        org_a = Organization(code="alpha", name="Alpha")
        org_b = Organization(code="bravo", name="Bravo")
        db.add_all([org_a, org_b])
        db.flush()
        team = Team(tenant_id=org_a.id, name="Ops")
        other_team = Team(tenant_id=org_a.id, name="Other")
        foreign_team = Team(tenant_id=org_b.id, name="Foreign")
        db.add_all([team, other_team, foreign_team])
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
                login="carol",
                display_name="Carol",
                password_hash=hash_password("password-carol-123"),
            ),
            User(
                tenant_id=org_a.id,
                login="outsider",
                display_name="Outsider",
                password_hash=hash_password("password-outsider-123"),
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
        for user in users[:3] + [users[5]]:
            db.add(TeamMembership(tenant_id=org_a.id, team_id=team.id, user_id=user.id))
        db.add(TeamMembership(tenant_id=org_a.id, team_id=other_team.id, user_id=users[3].id))
        db.add(TeamMembership(tenant_id=org_b.id, team_id=foreign_team.id, user_id=users[4].id))
        db.commit()
        ids = {user.login: user.id for user in users}
        ids.update(team=team.id, other_team=other_team.id, foreign_team=foreign_team.id)
    yield app, ids, updates, removals
    app.state.engine.dispose()


def _login(client: TestClient, org: str, login: str, password: str):
    response = client.post(
        "/api/v1/auth/login",
        json={"organization_code": org, "login": login, "password": password},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_direct_full_duplex_call_is_team_scoped_and_issues_limited_token(call_seeded):
    app, ids, _, removals = call_seeded
    with TestClient(app) as client:
        alice = _login(client, "alpha", "alice", "password-alice-123")
        bob = _login(client, "alpha", "bob", "password-bob-123")
        outsider = _login(client, "alpha", "outsider", "password-outsider-123")
        foreign = _login(client, "bravo", "foreign", "password-foreign-123")
        viewer = _login(client, "alpha", "viewer", "password-viewer-123")

        created = client.post(
            "/api/v1/calls",
            headers=alice,
            json={"team_id": ids["team"], "participant_user_ids": [ids["bob"]], "mode": "duplex"},
        )
        assert created.status_code == 201, created.text
        call = created.json()
        assert call["kind"] == "direct"
        assert call["mode"] == "duplex"
        assert call["status"] == "ringing"
        invitation = client.get("/api/v1/calls/invitations", headers=bob)
        assert [row["id"] for row in invitation.json()] == [call["id"]]
        assert (
            client.post(f"/api/v1/calls/{call['id']}/join-token", headers=outsider).status_code
            == 404
        )
        assert (
            client.post(f"/api/v1/calls/{call['id']}/join-token", headers=foreign).status_code
            == 404
        )

        joined = client.post(f"/api/v1/calls/{call['id']}/join-token", headers=bob)
        assert joined.status_code == 200, joined.text
        assert joined.json()["can_publish"] is True
        assert joined.json()["token_expires_in_seconds"] == 300
        token_claims = jwt.decode(
            joined.json()["participant_token"],
            "test-livekit-secret-at-least-32-bytes",
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
        room_name = token_claims["video"]["room"]
        assert room_name.startswith("rasad-")
        assert token_claims["video"]["canPublish"] is True
        assert token_claims["video"]["canSubscribe"] is True
        assert token_claims["video"]["canPublishData"] is False
        assert (
            client.post(f"/api/v1/calls/{call['id']}/join-token", headers=viewer).status_code == 403
        )

        left = client.post(f"/api/v1/calls/{call['id']}/leave", headers=bob)
        assert left.status_code == 200
        assert removals == [(room_name, str(ids["bob"]))]


def test_group_and_ptt_floor_are_server_controlled(call_seeded):
    app, ids, updates, _ = call_seeded
    with TestClient(app) as client:
        alice = _login(client, "alpha", "alice", "password-alice-123")
        bob = _login(client, "alpha", "bob", "password-bob-123")
        carol = _login(client, "alpha", "carol", "password-carol-123")
        viewer = _login(client, "alpha", "viewer", "password-viewer-123")

        assert (
            client.post(
                "/api/v1/calls",
                headers=alice,
                json={"team_id": ids["team"], "participant_user_ids": [ids["bob"]], "mode": "ptt"},
            ).status_code
            == 201
        )
        assert (
            client.post(
                "/api/v1/calls",
                headers=alice,
                json={
                    "team_id": ids["team"],
                    "participant_user_ids": [ids["outsider"]],
                    "mode": "ptt",
                },
            ).status_code
            == 404
        )
        assert (
            client.post(
                "/api/v1/calls",
                headers=viewer,
                json={
                    "team_id": ids["team"],
                    "participant_user_ids": [ids["alice"]],
                    "mode": "ptt",
                },
            ).status_code
            == 403
        )

        created = client.post(
            "/api/v1/calls",
            headers=alice,
            json={
                "team_id": ids["team"],
                "participant_user_ids": [ids["bob"], ids["carol"]],
                "mode": "ptt",
            },
        )
        assert created.status_code == 201, created.text
        call_id = created.json()["id"]
        alice_join = client.post(f"/api/v1/calls/{call_id}/join-token", headers=alice)
        bob_join = client.post(f"/api/v1/calls/{call_id}/join-token", headers=bob)
        assert alice_join.status_code == bob_join.status_code == 200
        assert alice_join.json()["can_publish"] is False
        assert bob_join.json()["can_publish"] is False

        first_floor = client.post(f"/api/v1/calls/{call_id}/floor/request", headers=alice)
        assert first_floor.status_code == 200, first_floor.text
        assert first_floor.json()["holder_user_id"] == ids["alice"]
        assert client.post(f"/api/v1/calls/{call_id}/floor/request", headers=bob).status_code == 409
        assert updates[-1][1:] == (str(ids["alice"]), True)
        released = client.post(f"/api/v1/calls/{call_id}/floor/release", headers=alice)
        assert released.status_code == 200
        assert released.json()["holder_user_id"] is None
        assert updates[-1][1:] == (str(ids["alice"]), False)
        second_floor = client.post(f"/api/v1/calls/{call_id}/floor/request", headers=bob)
        assert second_floor.status_code == 200
        assert second_floor.json()["holder_user_id"] == ids["bob"]
        current = client.get(f"/api/v1/calls/{call_id}", headers=carol)
        assert current.status_code == 200
        assert current.json()["kind"] == "group"
        assert current.json()["floor_holder_user_id"] == ids["bob"]


def test_call_tokens_are_disabled_without_livekit_configuration(call_seeded):
    app, ids, _, _ = call_seeded
    app.state.livekit_url = None
    app.state.livekit_api_key = None
    app.state.livekit_api_secret = None
    with TestClient(app) as client:
        alice = _login(client, "alpha", "alice", "password-alice-123")
        bob = _login(client, "alpha", "bob", "password-bob-123")
        call = client.post(
            "/api/v1/calls",
            headers=alice,
            json={"team_id": ids["team"], "participant_user_ids": [ids["bob"]], "mode": "duplex"},
        ).json()
        denied = client.post(f"/api/v1/calls/{call['id']}/join-token", headers=bob)
        assert denied.status_code == 503


def test_call_invalid_mode_and_duplicate_participants_are_rejected(call_seeded):
    app, ids, _, _ = call_seeded
    with TestClient(app) as client:
        alice = _login(client, "alpha", "alice", "password-alice-123")
        assert (
            client.post(
                "/api/v1/calls",
                headers=alice,
                json={
                    "team_id": ids["team"],
                    "participant_user_ids": [ids["bob"], ids["bob"]],
                    "mode": "duplex",
                },
            ).status_code
            == 422
        )
        assert (
            client.post(
                "/api/v1/calls",
                headers=alice,
                json={"team_id": ids["team"], "participant_user_ids": [ids["bob"]], "mode": "bad"},
            ).status_code
            == 422
        )


def test_call_token_expiry_claims_are_short_lived(call_seeded):
    app, ids, _, _ = call_seeded
    with TestClient(app) as client:
        alice = _login(client, "alpha", "alice", "password-alice-123")
        bob = _login(client, "alpha", "bob", "password-bob-123")
        created = client.post(
            "/api/v1/calls",
            headers=alice,
            json={"team_id": ids["team"], "participant_user_ids": [ids["bob"]], "mode": "duplex"},
        ).json()
        joined = client.post(f"/api/v1/calls/{created['id']}/join-token", headers=bob).json()
        payload = jwt.decode(
            joined["participant_token"],
            "test-livekit-secret-at-least-32-bytes",
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
        assert payload["exp"] > payload["nbf"]
        assert payload["exp"] - payload["nbf"] <= 300
