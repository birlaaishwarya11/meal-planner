# 0003. Official nutrition data sources (no invented values)

- Status: Accepted
- Date: 2026-06-07
- Deciders: Project owner

## Context

Nutrition values must be accurate and traceable to official sources — the owner
explicitly required that we not make up macro/micronutrient numbers. Two distinct
kinds of value are needed:

1. **Per-person recommended daily targets** (a person's "needs").
2. **Per-food nutrient values** (for recipes/ingredients — Phase 2+).

## Decision

1. **Recommended daily targets** use the official **FDA Daily Values**, codified
   in **21 CFR §101.9** (Reference Daily Intakes + Daily Reference Values for
   adults and children ≥4 years), retrieved from the eCFR. These are encoded as
   cited constants in `src/lib/nutrition.ts` (e.g. protein 50 g, fiber 28 g,
   sodium 2300 mg, potassium 4700 mg, calcium 1300 mg, iron 18 mg, vitamin D
   20 µg). They are the default targets for a new person.
   - Calorie/macro estimates from a person's profile use the published
     **Mifflin-St Jeor** equation, standard activity multipliers, an
     **AMDR-compliant** 20% protein / 50% carb / 30% fat split (Institute of
     Medicine DRI ranges), and ~14 g fiber per 1,000 kcal (IOM/DGA). These are
     estimates and are labeled as such in the UI.

2. **Per-food nutrient values** (Phase 2) will use the **USDA FoodData Central**
   API (`https://api.nal.usda.gov/fdc/v1/foods/search` and `/food/{fdcId}`), a
   public-domain (CC0) U.S. government database, accessed server-side with a free
   `data.gov` key (`USDA_FDC_API_KEY`). The exact `foodNutrients` field shape will
   be verified against the FDC OpenAPI spec at integration time, not assumed.

## Consequences

- Positive: every nutrition number is traceable to an official source; defaults
  are real on day one.
- Negative: FDA Daily Values are general adult references, not personalized DRIs
  by age/sex/life-stage — the calculator and per-person editing exist to refine
  them. USDA FDC requires a key and has rate limits (DEMO_KEY is very limited).

## References

- FDA Daily Values — 21 CFR §101.9 (via eCFR, ecfr.gov)
- USDA FoodData Central — https://fdc.nal.usda.gov/api-guide/
- src/lib/nutrition.ts
