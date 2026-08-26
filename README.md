# on-track

An 8-bit life tracker. Work out which goal to fund first from a real UK
take-home figure, and track the skills you are learning as a skill tree.

Built for two people. Android first, iOS kept buildable.

## What it does

**Works out your route.** Enter a gross salary and it computes take-home through
UK income tax, National Insurance, student loan and pension relief, then
compares three ways of funding your goals and recommends one in plain English:

> Snowball finishes the jewellery bench 3 months sooner than balanced, but
> pushes the holiday back by 1 month.

**Tracks what you are learning.** Skill trees are directed graphs, not
checklists, so skills converge where the craft converges. Soldering needs both
an understanding of metals and the ability to cut a clean joint. Start from a
template, fork it, or build your own.

**Makes it a game.** XP, levels, streaks and achievements, all derived from what
you have actually done rather than from counters.

**Shares progress, not money.** A friend sees your level and your skills. They
never see your income, outgoings, goal costs or contribution amounts.

## Getting started

```bash
pnpm install
pnpm mobile
```

The app runs without a backend, on placeholder data, so you can work on it
before setting anything up. For real accounts see [docs/setup.md](docs/setup.md):
a Supabase project, two Google OAuth clients, and a development build.

## Layout

```
apps/mobile        Expo app (expo-router, Skia canvas, NativeWind)
packages/core      Pure TypeScript: tax engine, allocator, graph, game rules
packages/pixel-ui  8-bit component library
supabase           Migrations, seeds, and development-only helpers
scripts            Verification and database tooling
```

`packages/core` holds every non-trivial rule as pure functions with no platform
dependencies. It is unit-testable in plain Node and importable by a web client
without change.

## The codebase as a graph

[![The source as a knowledge graph: 456 nodes, 1,168 edges, 24 clusters](docs/knowledge-graph.svg)](docs/knowledge-graph.svg)

Built by [graphify](https://github.com/Graphify-Labs/graphify) straight from the
AST: 456 nodes and 1,168 edges over 76 files, grouped into 24 clusters it worked
out for itself. Open it full size, since the middle is dense at README width.

The outside of it reads as the layout above. Tax and student loan on the right,
pixel-ui left of centre, the skill tree in the middle, the Postgres triggers off
in their own corner. The shell scripts float free at the top, joined to nothing,
which is right, since they drive Docker and pnpm from outside the app. The
ranking underneath is blunter. `requireSupabase()` is the most connected node in
the repo at 36 edges, which is an honest account of where the coupling sits, and
`Pence` is next at 23, because every money value in `packages/core` is an integer
number of pence and no float goes near it.

```bash
./scripts/graph.sh    # rebuild the graph, refresh the image above
```

It runs the local AST pass only, so it needs no API key and no network, and an
unchanged tree re-exports to a byte-identical file. `.graphifyignore` keeps the
lockfiles, generated types and config manifests out: a `package.json` graphs as
one node per key, so `devDependencies` arrives as a concept and crowds out the
code it configures.

The toolchain is Python, pinned in `pyproject.toml` and `uv.lock`, and the script
syncs it for you. It needs [uv](https://docs.astral.sh/uv/) and nothing else:

```bash
brew install uv    # if you do not have it
uv sync            # what the script runs first
```

Once the graph is built, `uv run graphify query "..."` answers from
`graphify-out/graph.json` instead of re-reading the tree.

## Working on it

```bash
./scripts/verify.sh          # format, lint, typecheck, test — use this
./scripts/test-schema.sh     # apply migrations to a throwaway Postgres and assert behaviour
./scripts/generate-db-types.sh   # regenerate DB types after a migration change
./scripts/graph.sh           # rebuild the knowledge graph and its image
```

Use `verify.sh` rather than chaining the commands. A shell pipeline reports the
exit code of its last stage, so `pnpm typecheck | tail` passes even when the
typecheck fails.

Both database scripts need Docker.

## Two things to know

**The tax figures are unverified.** `packages/core/src/money/tax/2026-27.ts` is
seeded from published 2025/26 values and marked `verified: false`. The app shows
a banner saying so. Every figure must be checked against gov.uk before the
output is trusted, and the golden tests recomputed. Do not fill them in from
memory.

**Nothing is stored that can be derived.** Goal balances come from the
contributions ledger, XP from completed skills, streaks from contribution
months, and a node's locked state from the graph. There is no counter anywhere
that can disagree with the data behind it.
