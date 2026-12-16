#!/usr/bin/env sh
set -eu

# Run from the backend directory with DATABASE_URL supplied by the scheduler.
exec "${PYTHON:-python3}" -m app.maintenance purge-expired-locations
