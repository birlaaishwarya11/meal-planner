# 0004. Recipe import and normalization to one standard format

- Status: Accepted
- Date: 2026-06-07
- Deciders: Project owner

## Context

The owner wants every recipe — however it arrives — stored as a "processed,
simplified version with the same structure for all recipes." Sources are pasted
text and recipe URLs. The structure must also support later phases (weekend prep
vs quick weekday assembly vs freezer backup).

## Decision Drivers

- One consistent schema for all recipes.
- URLs can't be fetched from the browser (CORS) — fetching must be server-side.
- Don't fabricate content: extraction must stay faithful to the source.

## Considered Options

- **AI normalization (Claude, structured output) for both text and URL** (chosen)
- Hand-written HTML/recipe parser (brittle across thousands of site layouts)
- Manual structured entry only (defeats the "paste and go" goal)

## Decision

- A single standard schema (`NormalizedRecipeSchema` in `src/lib/recipeAI.ts`):
  `name`, `servings`, `totalTimeMinutes`, `ingredients[]` (quantity/unit/item/note),
  `steps[]`, `tags[]`, `prepType` ∈ {prep, assembly, freezer}.
- Normalization uses Claude via the Anthropic SDK's **structured outputs**
  (`messages.parse` + a zod schema), so the model must return schema-valid JSON.
  Model: `claude-opus-4-8`. The system prompt forbids inventing ingredients,
  quantities, or steps.
- **URL imports** are fetched **server-side** (`fetchRecipeTextFromUrl`). We
  prefer embedded schema.org **JSON-LD `Recipe`** blocks (which most recipe sites
  publish and which are far more reliable than scraped prose) and fall back to
  stripped page text. Only http(s) URLs; content is capped before sending.
- Persistence reuses the `Recipe` model (Phase 0). Recipe fields are JSON-encoded
  strings (SQLite-portable, per ADR-0002).
- If `ANTHROPIC_API_KEY` is absent, import returns HTTP 503 with a clear message
  rather than failing opaquely.

## Consequences

- Positive: any pasted recipe or supported URL lands in one consistent, editable
  structure; robust to varied site layouts via JSON-LD.
- Negative: import requires an Anthropic API key and a network round-trip; some
  pages block server-side fetches or omit JSON-LD (we degrade to page text).
  Per-recipe **nutrition is not computed here** — it is deferred to a USDA
  FoodData Central-backed step (Phase 2b) so we never display invented numbers;
  the editor exposes optional manual per-serving fields meanwhile.

## References

- src/lib/recipeAI.ts, src/app/api/recipes/import/route.ts
- src/app/(app)/recipes/*, ADR-0003 (nutrition sources)
