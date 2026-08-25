#!/usr/bin/env bash
#
# Regenerate packages/core/src/db/generated.ts from the migrations.
#
# Applies every migration to a throwaway Postgres and generates types from the
# result, so the types always describe what the migrations actually produce
# rather than what someone believed they produced.
#
# Requires Docker. Run after changing anything in supabase/migrations.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTAINER="ontrack-typegen"
PORT="${TYPEGEN_PORT:-55433}"
PASSWORD="typegen"
DB_URL="postgresql://postgres:${PASSWORD}@127.0.0.1:${PORT}/postgres"
OUTPUT="${REPO_ROOT}/packages/core/src/db/generated.ts"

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

echo "==> Generating types"
pnpm dlx supabase@2 gen types typescript --db-url "$DB_URL" --schema public > "$OUTPUT"

echo "==> Wrote ${OUTPUT#"$REPO_ROOT"/} ($(wc -l < "$OUTPUT" | tr -d ' ') lines)"
