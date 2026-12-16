from __future__ import annotations

import argparse
import logging
import os
from datetime import datetime, timezone

from sqlalchemy import Engine, create_engine, delete, select
from sqlalchemy.orm import Session

from .models import LocationPoint

logger = logging.getLogger(__name__)


def purge_expired_location_points(
    engine: Engine,
    *,
    now: datetime | None = None,
    batch_size: int = 1000,
) -> int:
    if batch_size < 1 or batch_size > 10000:
        raise ValueError("batch_size must be between 1 and 10000")
    cutoff = now or datetime.now(timezone.utc)
    deleted_total = 0

    while True:
        with Session(engine) as db:
            expired_ids = list(
                db.scalars(
                    select(LocationPoint.id)
                    .where(LocationPoint.expires_at <= cutoff)
                    .order_by(LocationPoint.id)
                    .limit(batch_size)
                )
            )
            if not expired_ids:
                break
            result = db.execute(delete(LocationPoint).where(LocationPoint.id.in_(expired_ids)))
            db.commit()
            deleted_total += result.rowcount or 0

    logger.info(
        "expired location purge complete: deleted=%s cutoff=%s",
        deleted_total,
        cutoff.isoformat(),
    )
    return deleted_total


def main() -> None:
    parser = argparse.ArgumentParser(description="Scheduled Team Rasad maintenance tasks")
    parser.add_argument(
        "task",
        choices=("purge-expired-locations",),
        help="The maintenance task to execute",
    )
    args = parser.parse_args()
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise SystemExit("DATABASE_URL must be set")
    engine = create_engine(database_url, pool_pre_ping=True)
    try:
        if args.task == "purge-expired-locations":
            purge_expired_location_points(engine)
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
