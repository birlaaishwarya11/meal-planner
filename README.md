# Meal Planner (new-planner)

A household meal planner: set per-person calorie, macro, and micronutrient
targets, scale portions to each person, and (in later phases) turn weekly themes
into weekend-prep + weekday-assembly plans with reusable components and freezer
backups. Built so **anyone** can sign up and configure their own household.

Nutrition values are grounded in **official sources** — never invented. See
[ADR-0003](docs/adr/0003-nutrition-data-sources.md).

## Stack

- **Next.js 16** (App Router) + **TypeScript** + **Tailwind CSS v4**
- **Prisma 7** over **SQLite** (local-first; swappable to Postgres — see
  [ADR-0001](docs/adr/0001-tech-stack.md))
- Hand-rolled auth: `jose` JWT session cookie + `bcryptjs`
  ([ADR-0002](docs/adr/0002-auth-and-persistence.md))
- Server-side **Anthropic** proxy (`/api/ai`) — the API key never reaches the
  browser

## Getting started

```bash
cp .env.example .env       # then fill in SESSION_SECRET (openssl rand -base64 48)
npm install
npx prisma migrate dev     # creates the local SQLite DB
npm run dev                # http://localhost:3000
```

### Environment variables (`.env`)

| Var | Purpose |
|---|---|
| `DATABASE_URL` | SQLite path (`file:./dev.db`) or a Postgres URL later |
| `SESSION_SECRET` | Signs auth cookies — generate with `openssl rand -base64 48` |
| `ANTHROPIC_API_KEY` | Server-side; enables `/api/ai` (Phase 2+). Blank = AI off |
| `USDA_FDC_API_KEY` | USDA FoodData Central key for food nutrition (Phase 2). `DEMO_KEY` for light testing |

## Roadmap

- **Phase 1 (done):** accounts; households & people; per-person calorie/macro
  targets + micronutrient targets (default = FDA Daily Values); a Mifflin-St Jeor
  calculator; portion scaling.
- **Phase 2 (done):** recipe booklet — paste recipe text **or** a URL, AI-normalized
  to one standard structure (name/servings/ingredients/steps/tags + a prep-type of
  weekend-prep / quick-assembly / freezer-backup); browse, edit, delete.
- **Phase 2b (next):** USDA FoodData Central-backed per-recipe nutrition, computed
  honestly (ingredient → USDA food → grams via USDA portion data), with coverage
  transparency. Until then the editor has optional manual per-serving fields.
- **Phase 3:** weekend-prep → weekday-assembly plans from a weekly theme/mood;
  reusable prep components; freezer backups.
- **Phase 4:** shopping lists aggregated and scaled to the household; cloud
  Postgres + deploy.

## Nutrition data sources

- **Recommended daily targets:** FDA Daily Values, 21 CFR §101.9 (via eCFR).
- **Energy/macros from profile:** Mifflin-St Jeor + AMDR ranges + IOM fiber
  guidance — all in [`src/lib/nutrition.ts`](src/lib/nutrition.ts), cited inline.
- **Per-food values (Phase 2):** USDA FoodData Central API (public domain, CC0).

## Project notes

ADRs live in [`docs/adr/`](docs/adr/). `CLAUDE.md` / `.claude/` are local-only
working notes and are git-ignored.
