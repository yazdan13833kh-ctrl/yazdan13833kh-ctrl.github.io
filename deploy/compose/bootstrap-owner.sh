#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

read -r -p "Organization code: " BOOTSTRAP_ORG_CODE
read -r -p "Organization name: " BOOTSTRAP_ORG_NAME
read -r -p "Owner login: " BOOTSTRAP_OWNER_LOGIN
read -r -p "Owner display name: " BOOTSTRAP_OWNER_NAME
read -r -s -p "Temporary owner password (12+ characters): " BOOTSTRAP_OWNER_PASSWORD
echo
read -r -s -p "Confirm password: " confirm_password
echo
if [[ "$BOOTSTRAP_OWNER_PASSWORD" != "$confirm_password" || ${#BOOTSTRAP_OWNER_PASSWORD} -lt 12 ]]; then
  echo "Passwords do not match or are shorter than 12 characters." >&2
  exit 2
fi
unset confirm_password
export BOOTSTRAP_ORG_CODE BOOTSTRAP_ORG_NAME BOOTSTRAP_OWNER_LOGIN BOOTSTRAP_OWNER_NAME BOOTSTRAP_OWNER_PASSWORD

docker compose run --rm --no-deps \
  -e BOOTSTRAP_ORG_CODE \
  -e BOOTSTRAP_ORG_NAME \
  -e BOOTSTRAP_OWNER_LOGIN \
  -e BOOTSTRAP_OWNER_NAME \
  -e BOOTSTRAP_OWNER_PASSWORD \
  api python -m app.bootstrap

unset BOOTSTRAP_ORG_CODE BOOTSTRAP_ORG_NAME BOOTSTRAP_OWNER_LOGIN BOOTSTRAP_OWNER_NAME BOOTSTRAP_OWNER_PASSWORD
echo "Owner created. Use a separate secure channel to provide credentials to the owner."
