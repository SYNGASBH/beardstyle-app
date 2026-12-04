#!/bin/sh
# Runs once, on first database initialization (docker-entrypoint-initdb.d).
# Creates demo logins only when SEED_DEMO_USERS=true. Development use only.
set -e
if [ "${SEED_DEMO_USERS:-false}" = "true" ]; then
  echo "SEED_DEMO_USERS=true: creating demo users (password demo123). Development only."
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -f /docker-entrypoint-initdb.d/seeds/demo_users.sql
else
  echo "SEED_DEMO_USERS is not true: skipping demo users."
fi
