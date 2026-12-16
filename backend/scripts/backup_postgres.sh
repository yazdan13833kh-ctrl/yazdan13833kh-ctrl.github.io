#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL from the secret manager}"
: "${BACKUP_DIR:?Set BACKUP_DIR to a separate, encrypted backup volume}"
: "${BACKUP_PASSPHRASE_FILE:?Set BACKUP_PASSPHRASE_FILE to a protected key file outside Git}"
[[ -r "$BACKUP_PASSPHRASE_FILE" ]] || { echo "Backup passphrase file is not readable" >&2; exit 2; }

install -d -m 700 "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
if [[ -z "${GNUPGHOME:-}" ]]; then
  GNUPGHOME=$(mktemp -d)
  GNUPGHOME_CREATED=1
  export GNUPGHOME
fi
cleanup() {
  rm -f "${temporary_archive:-}" "${temporary_checksum:-}"
  if [[ -n "${GNUPGHOME_CREATED:-}" ]]; then rm -rf "$GNUPGHOME"; fi
}
trap cleanup EXIT

pg_url=$(python3 - "$DATABASE_URL" <<'PY'
import sys
from urllib.parse import urlsplit, urlunsplit
url = urlsplit(sys.argv[1])
scheme = "postgresql" if url.scheme == "postgresql+psycopg" else url.scheme
print(urlunsplit((scheme, url.netloc, url.path, url.query, url.fragment)))
PY
)
stamp=$(date -u +%Y%m%dT%H%M%SZ)-$$
archive="$BACKUP_DIR/team-rasad-${stamp}.dump.gpg"
temporary_archive=$(mktemp "$BACKUP_DIR/.team-rasad-${stamp}.XXXXXX")
temporary_checksum=$(mktemp "$BACKUP_DIR/.team-rasad-${stamp}.sha256.XXXXXX")

pg_dump --format=custom --compress=9 --no-owner --no-acl --dbname="$pg_url" \
  | gpg --batch --yes --pinentry-mode loopback \
      --passphrase-file "$BACKUP_PASSPHRASE_FILE" \
      --symmetric --cipher-algo AES256 --output "$temporary_archive"
chmod 600 "$temporary_archive"
sha256sum "$temporary_archive" > "$temporary_checksum"
mv "$temporary_archive" "$archive"
mv "$temporary_checksum" "${archive}.sha256"
chmod 600 "$archive" "${archive}.sha256"
printf 'Encrypted PostgreSQL backup created: %s\n' "$archive"
