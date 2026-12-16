#!/bin/sh
set -eu
: "${APP_DB_PASSWORD:?APP_DB_PASSWORD is required}"

psql --set=ON_ERROR_STOP=1 \
  --username="$POSTGRES_USER" \
  --dbname="$POSTGRES_DB" <<'SQL'
\getenv app_password APP_DB_PASSWORD
CREATE ROLE team_rasad LOGIN PASSWORD :'app_password';
GRANT CONNECT, TEMPORARY ON DATABASE team_rasad TO team_rasad;
GRANT USAGE, CREATE ON SCHEMA public TO team_rasad;
ALTER SCHEMA public OWNER TO team_rasad;
SQL
