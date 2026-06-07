"use client";

import { useMemo, useState } from "react";
import type { Ingredient } from "@/lib/recipe";
import { PREP_TYPE_LABELS } from "@/lib/recipe";
import { updateRecipe } from "../actions";

export interface RecipeInitial {
  id: string;
  name: string;
  servings: number;
  prepType: string;
  sourceUrl: string | null;
  tags: string[];
  ingredients: Ingredient[];
  steps: string[];
  nutrition: {
    calories: number | null;
    protein: number | null;
    carb: number | null;
    fat: number | null;
    fiber: number | null;
  } | null;
}

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none";

const blankIngredient = (): Ingredient => ({
  quantity: "",
  unit: "",
  item: "",
  note: "",
});

export default function RecipeEditor({ initial }: { initial: RecipeInitial }) {
  const [name, setName] = useState(initial.name);
  const [servings, setServings] = useState(String(initial.servings));
  const [prepType, setPrepType] = useState(initial.prepType);
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    initial.ingredients.length ? initial.ingredients : [blankIngredient()],
  );
  const [steps, setSteps] = useState<string[]>(
    initial.steps.length ? initial.steps : [""],
  );

  const [nCalories, setNCalories] = useState(num(initial.nutrition?.calories));
  const [nProtein, setNProtein] = useState(num(initial.nutrition?.protein));
  const [nCarb, setNCarb] = useState(num(initial.nutrition?.carb));
  const [nFat, setNFat] = useState(num(initial.nutrition?.fat));
  const [nFiber, setNFiber] = useState(num(initial.nutrition?.fiber));

  const ingredientsJson = useMemo(
    () =>
      JSON.stringify(
        ingredients
          .filter((i) => i.item.trim())
          .map((i) => ({
            quantity: emptyToNull(i.quantity),
            unit: emptyToNull(i.unit),
            item: i.item.trim(),
            note: emptyToNull(i.note),
          })),
      ),
    [ingredients],
  );
  const stepsJson = useMemo(
    () => JSON.stringify(steps.map((s) => s.trim()).filter(Boolean)),
    [steps],
  );

  function updateIngredient(i: number, patch: Partial<Ingredient>) {
    setIngredients((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, ...patch } : row)),
    );
  }

  return (
    <form action={updateRecipe} className="mt-4 space-y-6">
      <input type="hidden" name="recipeId" value={initial.id} />
      <input type="hidden" name="ingredientsJson" value={ingredientsJson} />
      <input type="hidden" name="stepsJson" value={stepsJson} />

      {/* Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Recipe name
            </span>
            <input
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${inputClass} text-base font-semibold`}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Servings
            </span>
            <input
              name="servings"
              type="number"
              min={1}
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Use as
            </span>
            <select
              name="prepType"
              value={prepType}
              onChange={(e) => setPrepType(e.target.value)}
              className={inputClass}
            >
              {Object.entries(PREP_TYPE_LABELS).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Tags (comma-separated)
            </span>
            <input
              name="tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="mexican, dinner, high-protein"
              className={inputClass}
            />
          </label>
        </div>
      </section>

      {/* Ingredients */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">Ingredients</h2>
        <div className="mt-3 space-y-2">
          {ingredients.map((ing, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input
                value={ing.quantity ?? ""}
                onChange={(e) => updateIngredient(i, { quantity: e.target.value })}
                placeholder="2"
                className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
              <input
                value={ing.unit ?? ""}
                onChange={(e) => updateIngredient(i, { unit: e.target.value })}
                placeholder="cups"
                className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
              <input
                value={ing.item}
                onChange={(e) => updateIngredient(i, { item: e.target.value })}
                placeholder="black beans"
                className="min-w-[8rem] flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
              <input
                value={ing.note ?? ""}
                onChange={(e) => updateIngredient(i, { note: e.target.value })}
                placeholder="drained"
                className="w-28 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  setIngredients((prev) => prev.filter((_, idx) => idx !== i))
                }
                className="px-2 text-slate-400 hover:text-red-500"
                aria-label="Remove ingredient"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setIngredients((prev) => [...prev, blankIngredient()])}
          className="mt-3 text-sm font-medium text-emerald-600 hover:underline"
        >
          + Add ingredient
        </button>
      </section>

      {/* Steps */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">Steps</h2>
        <ol className="mt-3 space-y-2">
          {steps.map((step, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-2 w-5 text-sm font-medium text-slate-400">
                {i + 1}.
              </span>
              <textarea
                value={step}
                onChange={(e) =>
                  setSteps((prev) =>
                    prev.map((s, idx) => (idx === i ? e.target.value : s)),
                  )
                }
                rows={2}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setSteps((prev) => prev.filter((_, idx) => idx !== i))}
                className="mt-2 px-2 text-slate-400 hover:text-red-500"
                aria-label="Remove step"
              >
                ✕
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => setSteps((prev) => [...prev, ""])}
          className="mt-3 text-sm font-medium text-emerald-600 hover:underline"
        >
          + Add step
        </button>
      </section>

      {/* Nutrition (manual, optional) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">
          Nutrition per serving{" "}
          <span className="text-sm font-normal text-slate-400">
            (optional, your own values)
          </span>
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Enter known values if you have them. Automatic calculation from USDA
          FoodData Central is coming next — we don&apos;t fill these with guesses.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <NutritionField label="Calories" name="nCalories" value={nCalories} onChange={setNCalories} />
          <NutritionField label="Protein (g)" name="nProtein" value={nProtein} onChange={setNProtein} />
          <NutritionField label="Carbs (g)" name="nCarb" value={nCarb} onChange={setNCarb} />
          <NutritionField label="Fat (g)" name="nFat" value={nFat} onChange={setNFat} />
          <NutritionField label="Fiber (g)" name="nFiber" value={nFiber} onChange={setNFiber} />
        </div>
      </section>

      <button
        type="submit"
        className="rounded-lg bg-emerald-600 px-6 py-2.5 font-medium text-white hover:bg-emerald-700"
      >
        Save recipe
      </button>
    </form>
  );
}

function NutritionField({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <input
        name={name}
        type="number"
        step="any"
        min={0}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
      />
    </label>
  );
}

function num(v: number | null | undefined): string {
  return v === null || v === undefined ? "" : String(v);
}
function emptyToNull(v: string | null): string | null {
  const t = (v ?? "").trim();
  return t === "" ? null : t;
}
