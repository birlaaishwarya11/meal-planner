import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  AINotConfiguredError,
  fetchRecipeTextFromUrl,
  normalizeRecipeText,
} from "@/lib/recipeAI";

const schema = z.object({
  householdId: z.string().min(1),
  sourceType: z.enum(["text", "url"]),
  content: z.string().min(1).max(20000),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const { householdId, sourceType, content } = parsed.data;

  // Ownership check.
  const household = await prisma.household.findUnique({
    where: { id: householdId },
    select: { ownerId: true },
  });
  if (!household || household.ownerId !== user.id) {
    return NextResponse.json({ error: "Household not found" }, { status: 404 });
  }

  try {
    const rawText =
      sourceType === "url"
        ? await fetchRecipeTextFromUrl(content.trim())
        : content;
    const normalized = await normalizeRecipeText(rawText);

    const recipe = await prisma.recipe.create({
      data: {
        householdId,
        name: normalized.name,
        sourceType,
        sourceUrl: sourceType === "url" ? content.trim() : null,
        servings: normalized.servings,
        ingredientsJson: JSON.stringify(normalized.ingredients),
        stepsJson: JSON.stringify(normalized.steps),
        tagsJson: JSON.stringify(normalized.tags),
        prepType: normalized.prepType,
        nutritionJson: null,
      },
    });
    return NextResponse.json({ id: recipe.id });
  } catch (error) {
    if (error instanceof AINotConfiguredError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to import recipe.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
