#!/usr/bin/env bash
#
# Run the full verification pipeline and fail loudly.
#
# Exists because `pnpm typecheck | tail -2` reports the exit code of `tail`,
# not of the typecheck, so a piped chain silently passes on a real failure.
# Always use this rather than chaining the individual commands by hand.

set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> format"
pnpm format:check

echo "==> lint"
pnpm lint

echo "==> typecheck"
pnpm typecheck

echo "==> test"
pnpm test

echo "==> all checks passed"
