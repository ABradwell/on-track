#!/usr/bin/env bash
#
# Rebuild the knowledge graph and refresh the picture of it in the README.
#
# Runs graphify's local AST pass only (--code-only), so this needs no API key
# and no network, and the same tree always produces the same graph. graphify's
# semantic pass over prose and images is a separate step that calls out to an
# LLM, and is deliberately not part of this script.
#
# The toolchain comes from pyproject.toml and uv.lock, so the graph is built by
# the same versions every time. Requires uv: https://docs.astral.sh/uv/

set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

IMAGE="docs/knowledge-graph.svg"

# matplotlib stamps the export with the current time unless told otherwise.
# Fixed here, with the hash salt in matplotlibrc, so re-exporting an unchanged
# graph produces an identical file instead of a 2,000 line diff.
export SOURCE_DATE_EPOCH=0

if ! command -v uv >/dev/null 2>&1; then
  echo "uv not found. Install it with:" >&2
  echo "  brew install uv" >&2
  echo "See https://docs.astral.sh/uv/ for other platforms." >&2
  exit 1
fi

echo "==> sync toolchain"
uv sync --frozen

echo "==> extract"
uv run graphify extract . --code-only

echo "==> export svg"
uv run graphify export svg

echo "==> refresh ${IMAGE}"
cp graphify-out/graph.svg "$IMAGE"

echo "==> graph rebuilt"
