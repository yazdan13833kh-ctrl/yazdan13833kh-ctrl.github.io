#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ $# != 3 || "$1" != "--confirm" ]]; then
  echo "Usage: $0 --confirm ARCHIVE_FILENAME restore_DATABASE_NAME" >&2
  echo "Only a new database whose name begins with restore_ is accepted." >&2
  exit 2
fi
archive="$2"
target_db="$3"
[[ "$archive" != */* && "$archive" != .* ]] || { echo "Pass a plain archive filename" >&2; exit 2; }
[[ "$target_db" =~ ^restore_[A-Za-z0-9_]+$ ]] || {
  echo "Restore target must be a new database with the restore_ prefix" >&2
  exit 2
}
[[ -s "backups/$archive" && -s "backups/$archive.sha256" ]] || {
  echo "Archive or checksum is missing from deploy/compose/backups" >&2
  exit 2
}
[[ -s .env && -s backup-passphrase.key ]] || {
  echo "Deployment environment or backup key is missing" >&2
  exit 2
}

# This generated env file is mode 600 and contains hex-only secret values.
set -a
# shellcheck disable=SC1091
. ./.env
set +a
export TARGET_DB="$target_db"
export DATABASE_URL="postgresql+psycopg://rasad_root:${POSTGRES_SUPERUSER_PASSWORD}@db:5432/${target_db}"

# createdb fails if the target exists, deliberately preventing overwrite.
docker compose --profile ops run --rm --no-deps --build \
  -e TARGET_DB backup sh -ec \
  'PGPASSWORD="$POSTGRES_PASSWORD" createdb --host=db --username="$POSTGRES_USER" "$TARGET_DB"'

docker compose --profile ops run --rm --no-deps \
  -e DATABASE_URL -e ALLOW_DESTRUCTIVE_RESTORE=yes \
  -e BACKUP_ARCHIVE="/backups/$archive" \
  backup /app/scripts/restore_postgres.sh

printf 'Restored into a new disposable database: %s\n' "$target_db"
printf 'Review it before any separately approved production cutover.\n'
