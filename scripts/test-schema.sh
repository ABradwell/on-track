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

export PGPASSWORD="$PASSWORD"

# pg_isready reports ready during initdb's own temporary startup, so the first
# real connection can still be refused. Wait on an actual query instead.
ready=false
for _ in $(seq 1 60); do
  if psql "$DB_URL" -q -c 'select 1' >/dev/null 2>&1; then ready=true; break; fi
  sleep 1
done

if [ "$ready" != true ]; then
  echo "Postgres did not become ready in time" >&2
  exit 1
fi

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
