"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  FDA_REFERENCE_MACROS,
  defaultMicroTargets,
} from "@/lib/nutrition";

function str(formData: FormData, key: string): string {
  return (formData.get(key) ?? "").toString().trim();
}

function numOrNull(formData: FormData, key: string): number | null {
  const raw = str(formData, key);
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/** Throw unless the current user owns the given household. */
async function assertOwnsHousehold(householdId: string, userId: string) {
  const household = await prisma.household.findUnique({
    where: { id: householdId },
    select: { ownerId: true },
  });
  if (!household || household.ownerId !== userId) {
    throw new Error("Not found");
  }
}

export async function createHousehold(formData: FormData) {
  const user = await requireUser();
  const name = str(formData, "name") || "My Household";
  await prisma.household.create({ data: { name, ownerId: user.id } });
  revalidatePath("/household");
  revalidatePath("/dashboard");
}

export async function deleteHousehold(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "householdId");
  await assertOwnsHousehold(id, user.id);
  await prisma.household.delete({ where: { id } });
  revalidatePath("/household");
  revalidatePath("/dashboard");
}

export async function addPerson(formData: FormData) {
  const user = await requireUser();
  const householdId = str(formData, "householdId");
  await assertOwnsHousehold(householdId, user.id);
  const name = str(formData, "name");
  if (!name) return;

  // New people start with the official FDA 2,000-kcal reference targets so the
  // numbers are real from day one; the user can recalculate from their profile.
  await prisma.person.create({
    data: {
      householdId,
      name,
      portionFactor: 1.0,
      calorieTarget: FDA_REFERENCE_MACROS.calorieTarget,
      proteinTarget: FDA_REFERENCE_MACROS.proteinTarget,
      carbTarget: FDA_REFERENCE_MACROS.carbTarget,
      fatTarget: FDA_REFERENCE_MACROS.fatTarget,
      fiberTarget: FDA_REFERENCE_MACROS.fiberTarget,
      microTargetsJson: JSON.stringify(defaultMicroTargets()),
    },
  });
  revalidatePath("/household");
  revalidatePath("/dashboard");
}

export async function deletePerson(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "personId");
  const person = await prisma.person.findUnique({
    where: { id },
    select: { householdId: true },
  });
  if (!person) return;
  await assertOwnsHousehold(person.householdId, user.id);
  await prisma.person.delete({ where: { id } });
  revalidatePath("/household");
  revalidatePath("/dashboard");
}

export async function updatePerson(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "personId");
  const person = await prisma.person.findUnique({
    where: { id },
    select: { householdId: true },
  });
  if (!person) throw new Error("Not found");
  await assertOwnsHousehold(person.householdId, user.id);

  // Micro targets arrive as a JSON string built on the client.
  let microTargetsJson: string | null = null;
  const microRaw = str(formData, "microTargetsJson");
  if (microRaw) {
    try {
      const parsed = JSON.parse(microRaw);
      microTargetsJson = JSON.stringify(parsed);
    } catch {
      microTargetsJson = null;
    }
  }

  const sex = str(formData, "sex");
  const activityLevel = str(formData, "activityLevel");
  const goal = str(formData, "goal");
  const portionFactor = numOrNull(formData, "portionFactor");

  await prisma.person.update({
    where: { id },
    data: {
      name: str(formData, "name") || "Unnamed",
      sex: sex || null,
      age: numOrNull(formData, "age"),
      heightCm: numOrNull(formData, "heightCm"),
      weightKg: numOrNull(formData, "weightKg"),
      activityLevel: activityLevel || null,
      goal: goal || null,
      portionFactor: portionFactor && portionFactor > 0 ? portionFactor : 1.0,
      calorieTarget: numOrNull(formData, "calorieTarget"),
      proteinTarget: numOrNull(formData, "proteinTarget"),
      carbTarget: numOrNull(formData, "carbTarget"),
      fatTarget: numOrNull(formData, "fatTarget"),
      fiberTarget: numOrNull(formData, "fiberTarget"),
      microTargetsJson,
      restrictions: str(formData, "restrictions") || null,
    },
  });
  revalidatePath("/household");
  revalidatePath("/dashboard");
  redirect("/household");
}
