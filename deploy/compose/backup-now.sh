#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ -s .env && -s backup-passphrase.key ]] || {
  echo "Run ./generate-env.sh and securely escrow the backup key first." >&2
  exit 2
}
mkdir -p backups
chmod 700 backups

docker compose --profile ops run --rm --build backup /app/scripts/backup_postgres.sh
