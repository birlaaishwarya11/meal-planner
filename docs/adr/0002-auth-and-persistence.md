# 0002. Local-first auth and persistence

- Status: Accepted
- Date: 2026-06-07
- Deciders: Project owner

## Context

The app needs accounts so each user (and "anyone and everyone") can set up their
own household. We want session-based auth that works on the edge (middleware) and
in server components, without pulling in a beta auth framework.

## Decision Drivers

- Keep dependencies stable (avoid `next-auth` v5 beta volatility).
- Sessions must be verifiable in Next.js middleware (edge runtime).
- Passwords stored safely.

## Considered Options

- **Hand-rolled sessions: `jose` JWT in an httpOnly cookie + `bcryptjs`** (chosen)
- Auth.js / NextAuth v5 (beta at time of writing)
- A hosted auth provider (Clerk/Supabase Auth) — adds external dependency

## Decision

- Passwords hashed with **bcryptjs** (`src/lib/auth.ts`).
- Session = a signed **JWT (`jose`, HS256)** stored in an httpOnly, SameSite=Lax
  cookie (`src/lib/session.ts`); `SESSION_SECRET` from env.
- `src/lib/session.ts` is edge-safe (no Node deps) so `middleware.ts` can verify
  the token and redirect unauthenticated users; full user loading happens in
  server components via `requireUser()`.
- Data model: `User` owns `Household`s; each `Household` has `Person`s and (future)
  `Recipe`s. Per-person macro targets are explicit columns; micronutrient targets
  are a JSON-encoded string (`microTargetsJson`) so SQLite stays portable and the
  nutrient set can grow without a migration.

## Consequences

- Positive: no beta auth dependency; sessions work in middleware; simple to reason
  about; swappable to Postgres later (ADR-0001).
- Negative: we own the auth code (no password reset / email verification yet — a
  later phase). JSON-encoded micros aren't queryable at the DB level (acceptable —
  we don't query them).

## References

- src/lib/auth.ts, src/lib/session.ts, src/middleware.ts, prisma/schema.prisma
