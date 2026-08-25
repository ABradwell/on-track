#!/usr/bin/env bash
#
# Apply every migration to a throwaway Postgres and run the behavioural tests
# in supabase/dev/schema-tests.sql against it.
#
# Covers what unit tests cannot: derived views, RLS isolation between users, and
# the check constraints. Requires Docker.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTAINER="ontrack-schema-test"
PORT="${SCHEMA_TEST_PORT:-55434}"
PASSWORD="schematest"
DB_URL="postgresql://postgres:${PASSWORD}@127.0.0.1:${PORT}/postgres"

cleanup() {
  docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "==> Starting throwaway Postgres on port ${PORT}"
cleanup
docker run --rm -d --name "$CONTAINER" \
  -e POSTGRES_PASSWORD="$PASSWORD" \
  -p "${PORT}:5432" postgres:16 >/dev/null

for _ in $(seq 1 60); do
  if docker exec "$CONTAINER" pg_isready -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done

export PGPASSWORD="$PASSWORD"

echo "==> Applying auth stub"
psql "$DB_URL" -q -v ON_ERROR_STOP=1 -f "${REPO_ROOT}/supabase/dev/auth-stub.sql"

echo "==> Applying migrations"
for migration in "${REPO_ROOT}"/supabase/migrations/*.sql; do
  echo "    $(basename "$migration")"
  psql "$DB_URL" -q -v ON_ERROR_STOP=1 -f "$migration"
done

echo "==> Running schema tests"
# Errors go to stderr as NOTICE/EXCEPTION; ON_ERROR_STOP makes any raise fatal.
psql "$DB_URL" -q -v ON_ERROR_STOP=1 -f "${REPO_ROOT}/supabase/dev/schema-tests.sql" 2>&1 |
  sed -e 's/^psql:.*NOTICE:  //' -e '/^$/d'

echo "==> Schema tests passed"
