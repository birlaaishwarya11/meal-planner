// Client-safe helpers for reading the JSON-encoded recipe fields stored in
// SQLite. Kept free of server-only imports so both server and client components
// can use the types.

export interface Ingredient {
  quantity: string | null;
  unit: string | null;
  item: string;
  note: string | null;
}

export interface RecipeNutrition {
  source: string;
  perServing: {
    calories: number | null;
    protein: number | null;
    carb: number | null;
    fat: number | null;
    fiber: number | null;
  };
}

export const PREP_TYPE_LABELS: Record<string, string> = {
  prep: "Weekend prep",
  assembly: "Quick assembly",
  freezer: "Freezer backup",
};

export const PREP_TYPE_BADGE: Record<string, string> = {
  prep: "bg-amber-100 text-amber-800",
  assembly: "bg-sky-100 text-sky-800",
  freezer: "bg-indigo-100 text-indigo-800",
};

export function parseIngredients(json: string | null | undefined): Ingredient[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? (v as Ingredient[]) : [];
  } catch {
    return [];
  }
}

export function parseSteps(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function parseTags(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function parseNutrition(
  json: string | null | undefined,
): RecipeNutrition | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json);
    if (v && typeof v === "object" && "perServing" in v) return v as RecipeNutrition;
    return null;
  } catch {
    return null;
  }
}

export function formatIngredient(ing: Ingredient): string {
  const qty = [ing.quantity, ing.unit].filter(Boolean).join(" ");
  const main = [qty, ing.item].filter(Boolean).join(" ");
  return ing.note ? `${main} (${ing.note})` : main;
}
