from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from starlette.requests import Request

from app.main import _rate_limit_key, create_app
from app.security import create_access_token

SECRET = "test-only-secret-at-least-32-bytes-long"


def _app(database_url="sqlite://"):
    return create_app(
        database_url=database_url,
        jwt_secret=SECRET,
        create_schema=True,
    )


def test_readiness_checks_database_and_liveness_stays_lightweight():
    app = _app()
    with TestClient(app) as client:
        assert client.get("/health").json() == {"status": "ok"}
        response = client.get("/health/ready")
        assert response.status_code == 200
        assert response.json() == {"status": "ready"}
    app.state.engine.dispose()


def test_readiness_returns_503_when_rate_limit_storage_is_unhealthy(monkeypatch):
    app = _app()
    monkeypatch.setattr(app.state, "rate_limit_storage_check", lambda: False)
    with TestClient(app) as client:
        assert client.get("/health").status_code == 200
        assert client.get("/health/ready").status_code == 503
    app.state.engine.dispose()


def test_cors_requires_an_explicit_allowed_origin(monkeypatch):
    monkeypatch.setenv("CORS_ALLOW_ORIGINS", "https://console.example.test")
    app = _app()
    with TestClient(app) as client:
        allowed = client.options(
            "/health",
            headers={
                "Origin": "https://console.example.test",
                "Access-Control-Request-Method": "GET",
            },
        )
        assert allowed.status_code == 200
        assert allowed.headers["access-control-allow-origin"] == "https://console.example.test"

        denied = client.options(
            "/health",
            headers={
                "Origin": "https://attacker.example.test",
                "Access-Control-Request-Method": "GET",
            },
        )
        assert denied.status_code == 400
        assert "access-control-allow-origin" not in denied.headers
    app.state.engine.dispose()


def test_default_rate_limit_returns_429(monkeypatch):
    monkeypatch.setenv("RATE_LIMIT_DEFAULT", "2/minute")
    app = _app()
    with TestClient(app) as client:
        assert client.get("/api/v1/me").status_code == 401
        assert client.get("/api/v1/me").status_code == 401
        limited = client.get("/api/v1/me")
        assert limited.status_code == 429
        assert "retry-after" in limited.headers
    app.state.engine.dispose()


def test_login_has_a_separate_stricter_rate_limit(monkeypatch):
    monkeypatch.setenv("RATE_LIMIT_DEFAULT", "100/minute")
    monkeypatch.setenv("LOGIN_RATE_LIMIT", "1/minute")
    app = _app()
    with TestClient(app) as client:
        request = {
            "organization_code": "unknown",
            "login": "nobody",
            "password": "wrong-password",
        }
        assert client.post("/api/v1/auth/login", json=request).status_code == 401
        assert client.post("/api/v1/auth/login", json=request).status_code == 429
    app.state.engine.dispose()


def test_production_requires_postgres_and_shared_rate_limit_storage(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("RATE_LIMIT_STORAGE_URI", "memory://")
    with pytest.raises(RuntimeError, match="PostgreSQL"):
        _app()

    postgres_url = "postgresql+psycopg://user:pass@127.0.0.1/test"
    with pytest.raises(RuntimeError, match="shared Redis"):
        _app(postgres_url)

    monkeypatch.setenv("RATE_LIMIT_STORAGE_URI", "memcached://127.0.0.1:11211")
    with pytest.raises(RuntimeError, match="shared Redis"):
        _app(postgres_url)


def test_wildcard_cors_configuration_is_rejected(monkeypatch):
    monkeypatch.setenv("CORS_ALLOW_ORIGINS", "*")
    with pytest.raises(RuntimeError, match="explicit origin allowlist"):
        _app()


def _request(remote: str, forwarded: str) -> Request:
    scope = {
        "type": "http",
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": "/",
        "raw_path": b"/",
        "query_string": b"",
        "headers": [(b"x-forwarded-for", forwarded.encode())],
        "client": (remote, 1234),
        "server": ("testserver", 80),
    }
    return Request(scope)


def test_forwarded_address_is_trusted_only_from_configured_proxy(monkeypatch):
    monkeypatch.delenv("RATE_LIMIT_TRUSTED_PROXIES", raising=False)
    assert _rate_limit_key(_request("127.0.0.1", "198.51.100.7")) == "127.0.0.1"

    monkeypatch.setenv("RATE_LIMIT_TRUSTED_PROXIES", "127.0.0.1/32")
    assert _rate_limit_key(_request("127.0.0.1", "198.51.100.7, 10.0.0.2")) == "198.51.100.7"


def test_authenticated_rate_limit_keys_are_per_user_behind_shared_nat():
    app = SimpleNamespace(state=SimpleNamespace(jwt_secret=SECRET, jwt_issuer="team-rasad-api"))

    def request_for(user_id: int) -> Request:
        token = create_access_token(
            user_id=user_id,
            tenant_id=7,
            secret=SECRET,
            issuer="team-rasad-api",
            minutes=5,
        )
        scope = _request("203.0.113.9", "").scope
        scope["app"] = app
        scope["headers"] = [(b"authorization", f"Bearer {token}".encode())]
        return Request(scope)

    assert _rate_limit_key(request_for(41)) == "user:7:41"
    assert _rate_limit_key(request_for(42)) == "user:7:42"
