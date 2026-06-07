# 0001. Technology stack: Next.js + Prisma + SQLite

- Status: Accepted
- Date: 2026-06-07
- Deciders: Project owner

## Context

The meal planner needs: a React UI, accounts + cloud-capable data, and a
server-side proxy for the Anthropic API (the key must never reach the browser).
The owner wants something that works today (local-first) but can move to a hosted
database later. An earlier prototype (the separate `meal-planner` CRA app) called
the Anthropic API directly from the browser, which cannot work (no credentials,
CORS) — so a server tier is required regardless.

## Decision Drivers

- Single language/repo for frontend + backend (the "small backend proxy").
- Keep the Anthropic API key server-side.
- Fast path to a running app; easy migration to Postgres later.
- Avoid beta/unstable auth libraries.

## Considered Options

- **Next.js (App Router) + TypeScript + Tailwind + Prisma + SQLite** (chosen)
- Next.js + Prisma + Postgres + Auth.js (more setup; needs a Postgres instance now)
- Next.js + Supabase (managed Postgres + Auth; adds a third-party dependency and
  account setup)

## Decision

Use **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4**, with **Prisma 7**
over **SQLite** via the `@prisma/adapter-better-sqlite3` driver adapter for local
development. API route handlers serve the Anthropic proxy server-side. Auth is
hand-rolled (see ADR-0002) to avoid depending on a beta auth library.

SQLite was chosen over Postgres-now for speed to a working v1; the Prisma schema
is written so the datasource provider + `DATABASE_URL` can be swapped to Postgres
(and the adapter to `@prisma/adapter-pg`) without changing application code.

## Consequences

- Positive: one repo, one deploy target; key stays server-side; minimal external
  dependencies; runs with no external accounts.
- Negative: SQLite is single-file and per-device — real cloud sync is deferred to
  a later phase (Phase 4). Prisma 7's `prisma-client` generator + required driver
  adapter is newer and less documented than Prisma 6.

## References

- prisma/schema.prisma, src/lib/db.ts
- Next.js 16 docs bundled at node_modules/next/dist/docs/
