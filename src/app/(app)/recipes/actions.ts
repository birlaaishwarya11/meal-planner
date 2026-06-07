"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

function str(formData: FormData, key: string): string {
  return (formData.get(key) ?? "").toString().trim();
}

function numOrNull(formData: FormData, key: string): number | null {
  const raw = str(formData, key);
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/** Verify the current user owns the household that this recipe belongs to. */
async function assertOwnsRecipe(recipeId: string, userId: string) {
  const recipe = await prisma.recipe.findUnique({
    where: { id: recipeId },
    select: { household: { select: { ownerId: true } } },
  });
  if (!recipe || recipe.household.ownerId !== userId) {
    throw new Error("Not found");
  }
}

export async function deleteRecipe(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "recipeId");
  await assertOwnsRecipe(id, user.id);
  await prisma.recipe.delete({ where: { id } });
  revalidatePath("/recipes");
  revalidatePath("/dashboard");
}

export async function updateRecipe(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "recipeId");
  await assertOwnsRecipe(id, user.id);

  const servings = numOrNull(formData, "servings");
  const tags = str(formData, "tags")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  // ingredients/steps arrive as JSON strings built on the client.
  const ingredientsJson = safeJsonArray(str(formData, "ingredientsJson"));
  const stepsJson = safeJsonArray(str(formData, "stepsJson"));

  // Optional manual per-serving nutrition (user-entered real values, not invented).
  const cal = numOrNull(formData, "nCalories");
  const protein = numOrNull(formData, "nProtein");
  const carb = numOrNull(formData, "nCarb");
  const fat = numOrNull(formData, "nFat");
  const fiber = numOrNull(formData, "nFiber");
  const hasNutrition =
    cal !== null || protein !== null || carb !== null || fat !== null || fiber !== null;
  const nutritionJson = hasNutrition
    ? JSON.stringify({
        source: "manual",
        perServing: { calories: cal, protein, carb, fat, fiber },
      })
    : null;

  const prepTypeRaw = str(formData, "prepType");
  const prepType = ["prep", "assembly", "freezer"].includes(prepTypeRaw)
    ? prepTypeRaw
    : "assembly";

  await prisma.recipe.update({
    where: { id },
    data: {
      name: str(formData, "name") || "Untitled recipe",
      servings: servings && servings > 0 ? Math.round(servings) : 1,
      prepType,
      ingredientsJson,
      stepsJson,
      tagsJson: JSON.stringify(tags),
      nutritionJson,
    },
  });
  revalidatePath("/recipes");
  revalidatePath(`/recipes/${id}`);
  redirect(`/recipes/${id}`);
}

function safeJsonArray(raw: string): string {
  if (!raw) return "[]";
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? JSON.stringify(parsed) : "[]";
  } catch {
    return "[]";
  }
}
