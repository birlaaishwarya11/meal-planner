/**
 * Nutrition reference values and calculations.
 *
 * SOURCES (no values are invented here):
 * - Daily Values (DV): U.S. FDA, codified in 21 CFR 101.9 — Reference Daily
 *   Intakes (RDIs) and Daily Reference Values (DRVs) for adults and children
 *   ≥4 years. Retrieved from the eCFR (ecfr.gov, Title 21 §101.9). These are the
 *   same values shown on the Nutrition Facts label (2,000 kcal reference diet).
 * - Resting energy: Mifflin MD, St Jeor ST, et al. "A new predictive equation
 *   for resting energy expenditure in healthy individuals." Am J Clin Nutr 1990.
 * - Macro distribution: Acceptable Macronutrient Distribution Ranges (AMDR),
 *   Institute of Medicine / National Academies Dietary Reference Intakes:
 *   protein 10–35%, carbohydrate 45–65%, fat 20–35% of energy.
 * - Fiber: ~14 g per 1,000 kcal (IOM DRI; Dietary Guidelines for Americans).
 *
 * Units: grams (g) for macros; mg or µg for micronutrients as noted per field.
 * Per-FOOD nutrient values (for recipes/ingredients) come from USDA FoodData
 * Central at runtime — see Phase 2; they are NOT hardcoded here.
 */

export type NutrientUnit = "g" | "mg" | "µg";

export interface NutrientMeta {
  key: string;
  label: string;
  unit: NutrientUnit;
  /** Official FDA Daily Value for adults & children ≥4y (21 CFR 101.9). */
  dailyValue: number;
  group: "macro" | "vitamin" | "mineral";
}

/** Macronutrients shown as primary targets (DRVs, 21 CFR 101.9). */
export const MACRO_NUTRIENTS: NutrientMeta[] = [
  { key: "protein", label: "Protein", unit: "g", dailyValue: 50, group: "macro" },
  { key: "carbohydrate", label: "Total Carbohydrate", unit: "g", dailyValue: 275, group: "macro" },
  { key: "fat", label: "Total Fat", unit: "g", dailyValue: 78, group: "macro" },
  { key: "saturatedFat", label: "Saturated Fat", unit: "g", dailyValue: 20, group: "macro" },
  { key: "fiber", label: "Dietary Fiber", unit: "g", dailyValue: 28, group: "macro" },
  { key: "addedSugars", label: "Added Sugars", unit: "g", dailyValue: 50, group: "macro" },
  { key: "cholesterol", label: "Cholesterol", unit: "mg", dailyValue: 300, group: "macro" },
];

/** Micronutrients (RDIs / DRVs, 21 CFR 101.9). */
export const MICRO_NUTRIENTS: NutrientMeta[] = [
  // Minerals
  { key: "sodium", label: "Sodium", unit: "mg", dailyValue: 2300, group: "mineral" },
  { key: "potassium", label: "Potassium", unit: "mg", dailyValue: 4700, group: "mineral" },
  { key: "calcium", label: "Calcium", unit: "mg", dailyValue: 1300, group: "mineral" },
  { key: "iron", label: "Iron", unit: "mg", dailyValue: 18, group: "mineral" },
  { key: "magnesium", label: "Magnesium", unit: "mg", dailyValue: 420, group: "mineral" },
  { key: "zinc", label: "Zinc", unit: "mg", dailyValue: 11, group: "mineral" },
  { key: "phosphorus", label: "Phosphorus", unit: "mg", dailyValue: 1250, group: "mineral" },
  { key: "iodine", label: "Iodine", unit: "µg", dailyValue: 150, group: "mineral" },
  { key: "selenium", label: "Selenium", unit: "µg", dailyValue: 55, group: "mineral" },
  { key: "copper", label: "Copper", unit: "mg", dailyValue: 0.9, group: "mineral" },
  { key: "manganese", label: "Manganese", unit: "mg", dailyValue: 2.3, group: "mineral" },
  { key: "chromium", label: "Chromium", unit: "µg", dailyValue: 35, group: "mineral" },
  { key: "molybdenum", label: "Molybdenum", unit: "µg", dailyValue: 45, group: "mineral" },
  { key: "chloride", label: "Chloride", unit: "mg", dailyValue: 2300, group: "mineral" },
  { key: "choline", label: "Choline", unit: "mg", dailyValue: 550, group: "mineral" },
  // Vitamins
  { key: "vitaminA", label: "Vitamin A", unit: "µg", dailyValue: 900, group: "vitamin" },
  { key: "vitaminC", label: "Vitamin C", unit: "mg", dailyValue: 90, group: "vitamin" },
  { key: "vitaminD", label: "Vitamin D", unit: "µg", dailyValue: 20, group: "vitamin" },
  { key: "vitaminE", label: "Vitamin E", unit: "mg", dailyValue: 15, group: "vitamin" },
  { key: "vitaminK", label: "Vitamin K", unit: "µg", dailyValue: 120, group: "vitamin" },
  { key: "thiamin", label: "Thiamin (B1)", unit: "mg", dailyValue: 1.2, group: "vitamin" },
  { key: "riboflavin", label: "Riboflavin (B2)", unit: "mg", dailyValue: 1.3, group: "vitamin" },
  { key: "niacin", label: "Niacin (B3)", unit: "mg", dailyValue: 16, group: "vitamin" },
  { key: "vitaminB6", label: "Vitamin B6", unit: "mg", dailyValue: 1.7, group: "vitamin" },
  { key: "folate", label: "Folate (B9)", unit: "µg", dailyValue: 400, group: "vitamin" },
  { key: "vitaminB12", label: "Vitamin B12", unit: "µg", dailyValue: 2.4, group: "vitamin" },
  { key: "biotin", label: "Biotin (B7)", unit: "µg", dailyValue: 30, group: "vitamin" },
  { key: "pantothenicAcid", label: "Pantothenic Acid (B5)", unit: "mg", dailyValue: 5, group: "vitamin" },
];

export const ALL_NUTRIENTS = [...MACRO_NUTRIENTS, ...MICRO_NUTRIENTS];

/** FDA Daily Values keyed by nutrient — the default daily micro targets. */
export function defaultMicroTargets(): Record<string, number> {
  return Object.fromEntries(MICRO_NUTRIENTS.map((n) => [n.key, n.dailyValue]));
}

// --- Energy & macro calculations -------------------------------------------

export type Sex = "male" | "female";
export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";
export type Goal = "lose" | "maintain" | "gain";

/** Activity multipliers applied to BMR to estimate total daily energy (TDEE). */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Sedentary (little/no exercise)",
  light: "Light (1–3 days/week)",
  moderate: "Moderate (3–5 days/week)",
  active: "Active (6–7 days/week)",
  very_active: "Very active (hard exercise / physical job)",
};

/** Mifflin-St Jeor resting metabolic rate (kcal/day). */
export function mifflinStJeorBMR(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "male" ? base + 5 : base - 161;
}

/** Adjust TDEE for goal: ~500 kcal/day deficit to lose, ~300 surplus to gain. */
export function applyGoal(tdee: number, goal: Goal): number {
  if (goal === "lose") return tdee - 500;
  if (goal === "gain") return tdee + 300;
  return tdee;
}

export interface MacroTargets {
  calorieTarget: number;
  proteinTarget: number; // g
  carbTarget: number; // g
  fatTarget: number; // g
  fiberTarget: number; // g
}

/**
 * Split a calorie target into macro grams using an AMDR-compliant default of
 * 20% protein / 50% carbohydrate / 30% fat, and 14 g fiber per 1,000 kcal.
 * (4 kcal/g protein & carb, 9 kcal/g fat.)
 */
export function macrosFromCalories(calories: number): MacroTargets {
  return {
    calorieTarget: Math.round(calories),
    proteinTarget: Math.round((calories * 0.2) / 4),
    carbTarget: Math.round((calories * 0.5) / 4),
    fatTarget: Math.round((calories * 0.3) / 9),
    fiberTarget: Math.round((calories / 1000) * 14),
  };
}

export interface CalculatorInput {
  sex?: string | null;
  age?: number | null;
  heightCm?: number | null;
  weightKg?: number | null;
  activityLevel?: string | null;
  goal?: string | null;
}

/**
 * Compute macro targets from a person's inputs when complete; otherwise return
 * null so callers can fall back to the FDA 2,000-kcal reference values.
 */
export function calculateMacroTargets(
  input: CalculatorInput,
): MacroTargets | null {
  const { sex, age, heightCm, weightKg, activityLevel, goal } = input;
  if (
    (sex !== "male" && sex !== "female") ||
    !age ||
    !heightCm ||
    !weightKg ||
    !activityLevel ||
    !(activityLevel in ACTIVITY_FACTORS)
  ) {
    return null;
  }
  const bmr = mifflinStJeorBMR(sex, weightKg, heightCm, age);
  const tdee = bmr * ACTIVITY_FACTORS[activityLevel as ActivityLevel];
  const adjusted = applyGoal(tdee, (goal as Goal) ?? "maintain");
  return macrosFromCalories(adjusted);
}

/** FDA 2,000-kcal reference macros, used when calculator inputs are incomplete. */
export const FDA_REFERENCE_MACROS: MacroTargets = {
  calorieTarget: 2000,
  proteinTarget: 50,
  carbTarget: 275,
  fatTarget: 78,
  fiberTarget: 28,
};
