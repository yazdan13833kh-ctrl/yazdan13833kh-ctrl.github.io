#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL to the intended restore target}"
: "${BACKUP_PASSPHRASE_FILE:?Set BACKUP_PASSPHRASE_FILE to a protected key file outside Git}"
: "${BACKUP_ARCHIVE:?Set BACKUP_ARCHIVE to a .dump.gpg archive}"
[[ -r "$BACKUP_PASSPHRASE_FILE" ]] || { echo "Backup passphrase file is not readable" >&2; exit 2; }
[[ -r "$BACKUP_ARCHIVE" ]] || { echo "Backup archive is not readable" >&2; exit 2; }
[[ -r "${BACKUP_ARCHIVE}.sha256" ]] || { echo "Backup checksum file is missing" >&2; exit 2; }
[[ "${ALLOW_DESTRUCTIVE_RESTORE:-}" == "yes" ]] || {
  echo "Restore is destructive; set ALLOW_DESTRUCTIVE_RESTORE=yes after confirming the target" >&2
  exit 2
}

pg_url=$(python3 - "$DATABASE_URL" <<'PY'
import sys
from urllib.parse import urlsplit, urlunsplit
url = urlsplit(sys.argv[1])
scheme = "postgresql" if url.scheme == "postgresql+psycopg" else url.scheme
print(urlunsplit((scheme, url.netloc, url.path, url.query, url.fragment)))
PY
)
expected=$(awk 'NR == 1 {print $1}' "${BACKUP_ARCHIVE}.sha256")
actual=$(sha256sum "$BACKUP_ARCHIVE" | awk '{print $1}')
[[ -n "$expected" && "$expected" == "$actual" ]] || {
  echo "Backup checksum mismatch; refusing restore" >&2
  exit 2
}

temporary_dump=$(mktemp "${TMPDIR:-/tmp}/team-rasad-restore.XXXXXX")
chmod 600 "$temporary_dump"
if [[ -z "${GNUPGHOME:-}" ]]; then
  GNUPGHOME=$(mktemp -d)
  GNUPGHOME_CREATED=1
  export GNUPGHOME
fi
cleanup() {
  rm -f "$temporary_dump"
  if [[ -n "${GNUPGHOME_CREATED:-}" ]]; then rm -rf "$GNUPGHOME"; fi
}
trap cleanup EXIT

gpg --batch --yes --pinentry-mode loopback \
  --passphrase-file "$BACKUP_PASSPHRASE_FILE" \
  --decrypt --output "$temporary_dump" "$BACKUP_ARCHIVE"
pg_restore --list "$temporary_dump" >/dev/null
pg_restore --exit-on-error --clean --if-exists --no-owner --no-acl \
  --dbname="$pg_url" "$temporary_dump"
printf 'Restore completed to the explicitly configured database target.\n'
