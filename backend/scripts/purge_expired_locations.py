"""Permanently remove expired location points; schedule this daily in deployment."""

from datetime import datetime, timezone

from sqlalchemy import create_engine, delete
from sqlalchemy.orm import Session

from app.models import LocationPoint


def purge_expired_locations(database_url: str) -> int:
    engine = create_engine(database_url, pool_pre_ping=True)
    try:
        with Session(engine) as db:
            result = db.execute(
                delete(LocationPoint).where(LocationPoint.expires_at <= datetime.now(timezone.utc))
            )
            db.commit()
            return result.rowcount or 0
    finally:
        engine.dispose()


if __name__ == "__main__":
    import os

    url = os.getenv("DATABASE_URL")
    if not url:
        raise SystemExit("DATABASE_URL must be set")
    print(f"Removed {purge_expired_locations(url)} expired location point(s)")
