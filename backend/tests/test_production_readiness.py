import os

import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.mark.skipif(
    os.getenv("OPERATIONS_INTEGRATION_TESTS") != "1",
    reason="requires disposable PostgreSQL and Redis services",
)
def test_production_readiness_and_shared_redis_rate_limits(monkeypatch):
    database_url = os.environ["DATABASE_URL"]
    redis_url = os.environ["RATE_LIMIT_STORAGE_URI"]
    if not database_url.startswith(("postgresql://", "postgresql+psycopg://")):
        pytest.fail("Operations integration tests must use a disposable PostgreSQL database")
    if not redis_url.startswith("redis://") or not redis_url.rstrip("/").endswith("/15"):
        pytest.fail("Use the isolated Redis database 15 for operations integration tests")

    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("RATE_LIMIT_DEFAULT", "2/minute")
    monkeypatch.setenv("LOGIN_RATE_LIMIT", "1/minute")
    monkeypatch.setenv("RATE_LIMIT_STORAGE_URI", redis_url)
    app_one = create_app(
        database_url=database_url, jwt_secret="ci-only-secret-long-enough-32-bytes"
    )
    app_two = create_app(
        database_url=database_url, jwt_secret="ci-only-secret-long-enough-32-bytes"
    )
    try:
        with TestClient(app_one) as client_one, TestClient(app_two) as client_two:
            ready = client_one.get("/health/ready")
            assert ready.status_code == 200
            assert ready.json() == {"status": "ready"}

            assert client_one.get("/api/v1/me").status_code == 401
            assert client_two.get("/api/v1/me").status_code == 401
            limited = client_one.get("/api/v1/me")
            assert limited.status_code == 429
            assert "retry-after" in limited.headers
    finally:
        app_one.state.engine.dispose()
        app_two.state.engine.dispose()
