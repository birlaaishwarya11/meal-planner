"use client";

import { useMemo, useState } from "react";
import {
  ACTIVITY_LABELS,
  MICRO_NUTRIENTS,
  calculateMacroTargets,
  defaultMicroTargets,
  type ActivityLevel,
} from "@/lib/nutrition";
import { updatePerson } from "../actions";

export interface PersonInitial {
  id: string;
  name: string;
  sex: string;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string;
  goal: string;
  portionFactor: number;
  calorieTarget: number | null;
  proteinTarget: number | null;
  carbTarget: number | null;
  fatTarget: number | null;
  fiberTarget: number | null;
  restrictions: string;
  micros: Record<string, number>;
}

type Str = string;
const s = (v: number | null | undefined): Str =>
  v === null || v === undefined ? "" : String(v);

const ACTIVITY_OPTIONS = Object.keys(ACTIVITY_LABELS) as ActivityLevel[];

export default function PersonEditor({ initial }: { initial: PersonInitial }) {
  // Profile inputs
  const [name, setName] = useState(initial.name);
  const [sex, setSex] = useState(initial.sex);
  const [age, setAge] = useState<Str>(s(initial.age));
  const [heightCm, setHeightCm] = useState<Str>(s(initial.heightCm));
  const [weightKg, setWeightKg] = useState<Str>(s(initial.weightKg));
  const [activityLevel, setActivityLevel] = useState(initial.activityLevel);
  const [goal, setGoal] = useState(initial.goal || "maintain");
  const [portionFactor, setPortionFactor] = useState<Str>(
    s(initial.portionFactor),
  );
  const [restrictions, setRestrictions] = useState(initial.restrictions);

  // Macro targets
  const [calorieTarget, setCalorieTarget] = useState<Str>(s(initial.calorieTarget));
  const [proteinTarget, setProteinTarget] = useState<Str>(s(initial.proteinTarget));
  const [carbTarget, setCarbTarget] = useState<Str>(s(initial.carbTarget));
  const [fatTarget, setFatTarget] = useState<Str>(s(initial.fatTarget));
  const [fiberTarget, setFiberTarget] = useState<Str>(s(initial.fiberTarget));

  // Micro targets keyed by nutrient
  const [micros, setMicros] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const n of MICRO_NUTRIENTS) out[n.key] = s(initial.micros[n.key]);
    return out;
  });

  const [calcNote, setCalcNote] = useState("");

  // Serialize micros to JSON for the hidden field consumed by the server action.
  const microsJson = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(micros)) {
      if (v !== "") {
        const num = Number(v);
        if (Number.isFinite(num)) out[k] = num;
      }
    }
    return JSON.stringify(out);
  }, [micros]);

  // Portion-scaled calorie preview (what this person's plate targets after scaling).
  const scaledCalories = useMemo(() => {
    const cal = Number(calorieTarget);
    const pf = Number(portionFactor);
    if (!Number.isFinite(cal) || !Number.isFinite(pf)) return null;
    return Math.round(cal * pf);
  }, [calorieTarget, portionFactor]);

  function handleCalculate() {
    const result = calculateMacroTargets({
      sex,
      age: age === "" ? null : Number(age),
      heightCm: heightCm === "" ? null : Number(heightCm),
      weightKg: weightKg === "" ? null : Number(weightKg),
      activityLevel,
      goal,
    });
    if (!result) {
      setCalcNote(
        "Enter sex, age, height, weight, and activity level to calculate targets.",
      );
      return;
    }
    setCalorieTarget(String(result.calorieTarget));
    setProteinTarget(String(result.proteinTarget));
    setCarbTarget(String(result.carbTarget));
    setFatTarget(String(result.fatTarget));
    setFiberTarget(String(result.fiberTarget));
    setCalcNote(
      `Calculated from Mifflin-St Jeor (${goal}). Split: 20% protein / 50% carb / 30% fat; fiber 14g per 1,000 kcal. Adjust any value as needed.`,
    );
  }

  function resetMicros() {
    const defaults = defaultMicroTargets();
    const out: Record<string, string> = {};
    for (const n of MICRO_NUTRIENTS) out[n.key] = String(defaults[n.key]);
    setMicros(out);
  }

  const minerals = MICRO_NUTRIENTS.filter((n) => n.group === "mineral");
  const vitamins = MICRO_NUTRIENTS.filter((n) => n.group === "vitamin");

  return (
    <form action={updatePerson} className="mt-6 space-y-6">
      <input type="hidden" name="personId" value={initial.id} />
      <input type="hidden" name="microTargetsJson" value={microsJson} />

      {/* Profile + calculator */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">Profile</h2>
        <p className="mt-1 text-sm text-slate-500">
          Optional — fill this in to auto-calculate calorie &amp; macro targets.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Name">
            <input
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Sex">
            <select
              name="sex"
              value={sex}
              onChange={(e) => setSex(e.target.value)}
              className={inputClass}
            >
              <option value="">—</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </Field>
          <Field label="Age (years)">
            <input
              name="age"
              type="number"
              min={0}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Height (cm)">
            <input
              name="heightCm"
              type="number"
              min={0}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Weight (kg)">
            <input
              name="weightKg"
              type="number"
              min={0}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Activity level">
            <select
              name="activityLevel"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value)}
              className={inputClass}
            >
              <option value="">—</option>
              {ACTIVITY_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {ACTIVITY_LABELS[a]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Goal">
            <select
              name="goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className={inputClass}
            >
              <option value="lose">Lose weight (−500 kcal)</option>
              <option value="maintain">Maintain</option>
              <option value="gain">Gain weight (+300 kcal)</option>
            </select>
          </Field>
          <Field label="Portion size (× standard)">
            <input
              name="portionFactor"
              type="number"
              step="0.05"
              min={0.1}
              value={portionFactor}
              onChange={(e) => setPortionFactor(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCalculate}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900"
          >
            Calculate targets from profile
          </button>
          {scaledCalories !== null && (
            <span className="text-sm text-slate-500">
              Portion-scaled plate target:{" "}
              <strong className="text-slate-700">{scaledCalories} kcal</strong>
            </span>
          )}
        </div>
        {calcNote && <p className="mt-2 text-sm text-emerald-700">{calcNote}</p>}
      </section>

      {/* Macro targets */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">Daily macro targets</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <Field label="Calories (kcal)">
            <input
              name="calorieTarget"
              type="number"
              value={calorieTarget}
              onChange={(e) => setCalorieTarget(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Protein (g)">
            <input
              name="proteinTarget"
              type="number"
              value={proteinTarget}
              onChange={(e) => setProteinTarget(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Carbs (g)">
            <input
              name="carbTarget"
              type="number"
              value={carbTarget}
              onChange={(e) => setCarbTarget(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Fat (g)">
            <input
              name="fatTarget"
              type="number"
              value={fatTarget}
              onChange={(e) => setFatTarget(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Fiber (g)">
            <input
              name="fiberTarget"
              type="number"
              value={fiberTarget}
              onChange={(e) => setFiberTarget(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </section>

      {/* Micronutrient targets */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">
            Micronutrient targets
          </h2>
          <button
            type="button"
            onClick={resetMicros}
            className="text-sm text-emerald-600 hover:underline"
          >
            Reset to FDA Daily Values
          </button>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Defaults are the official FDA Daily Values (21 CFR §101.9) for adults.
          Tune them per person as needed.
        </p>

        <h3 className="mt-4 text-sm font-semibold text-slate-600">Minerals</h3>
        <MicroGrid items={minerals} micros={micros} setMicros={setMicros} />

        <h3 className="mt-4 text-sm font-semibold text-slate-600">Vitamins</h3>
        <MicroGrid items={vitamins} micros={micros} setMicros={setMicros} />
      </section>

      {/* Restrictions */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <Field label="Dietary restrictions / allergies (optional)">
          <textarea
            name="restrictions"
            value={restrictions}
            onChange={(e) => setRestrictions(e.target.value)}
            rows={2}
            placeholder="e.g. dairy-free, no shellfish, low-FODMAP"
            className={inputClass}
          />
        </Field>
      </section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="rounded-lg bg-emerald-600 px-6 py-2.5 font-medium text-white hover:bg-emerald-700"
        >
          Save targets
        </button>
      </div>
    </form>
  );
}

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

function MicroGrid({
  items,
  micros,
  setMicros,
}: {
  items: typeof MICRO_NUTRIENTS;
  micros: Record<string, string>;
  setMicros: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((n) => (
        <label key={n.key} className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">
            {n.label}
          </span>
          <div className="flex items-center">
            <input
              type="number"
              step="any"
              min={0}
              value={micros[n.key] ?? ""}
              onChange={(e) =>
                setMicros((prev) => ({ ...prev, [n.key]: e.target.value }))
              }
              className="w-full rounded-l-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 focus:outline-none"
            />
            <span className="rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 px-2 py-1.5 text-xs text-slate-500">
              {n.unit}
            </span>
          </div>
        </label>
      ))}
    </div>
  );
}
