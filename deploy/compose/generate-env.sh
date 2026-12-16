#!/usr/bin/env bash
set -euo pipefail
umask 077

cd "$(dirname "$0")"
if [[ -e .env ]]; then
  echo ".env already exists; refusing to overwrite secrets" >&2
  exit 1
fi

domain="${1:-}"
# Accept a DNS hostname only: no URL, path, port, wildcard, or empty label.
if [[ ! "$domain" =~ ^([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$ ]]; then
  echo "Usage: $0 public.example.com (DNS hostname only; no scheme or port)" >&2
  exit 2
fi

jwt_secret=$(openssl rand -hex 32)
postgres_superuser_password=$(openssl rand -hex 32)
app_db_password=$(openssl rand -hex 32)
redis_password=$(openssl rand -hex 32)
backup_passphrase=$(openssl rand -hex 32)
backup_uid=$(id -u)
backup_gid=$(id -g)

cat > .env <<EOF
PUBLIC_DOMAIN=$domain
APP_ENV=production
JWT_SECRET=$jwt_secret
JWT_ISSUER=team-rasad-api
ACCESS_TOKEN_MINUTES=15
REFRESH_TOKEN_DAYS=30
POSTGRES_SUPERUSER_PASSWORD=$postgres_superuser_password
APP_DB_PASSWORD=$app_db_password
REDIS_PASSWORD=$redis_password
BACKUP_UID=$backup_uid
BACKUP_GID=$backup_gid
CORS_ALLOW_ORIGINS=https://$domain
RATE_LIMIT_DEFAULT=120/minute
LOGIN_RATE_LIMIT=10/minute
RATE_LIMIT_STORAGE_URI=redis://:$redis_password@redis:6379/0
RATE_LIMIT_TRUSTED_PROXIES=172.29.0.2/32
CHAT_MEDIA_DIR=/var/lib/team_rasad/media
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
EOF
printf '%s\n' "$backup_passphrase" > backup-passphrase.key
chmod 600 .env backup-passphrase.key
mkdir -p backups
chmod 700 backups
echo "Created .env, backup-passphrase.key and a private backups directory. Store the passphrase in a separate secret manager before relying on backups."
