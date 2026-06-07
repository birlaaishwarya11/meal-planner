import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  parseIngredients,
  parseNutrition,
  parseSteps,
  parseTags,
} from "@/lib/recipe";
import RecipeEditor, { type RecipeInitial } from "./RecipeEditor";

export default async function RecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const recipe = await prisma.recipe.findUnique({
    where: { id },
    include: { household: { select: { ownerId: true, name: true } } },
  });
  if (!recipe || recipe.household.ownerId !== user.id) {
    notFound();
  }

  const nutrition = parseNutrition(recipe.nutritionJson);
  const initial: RecipeInitial = {
    id: recipe.id,
    name: recipe.name,
    servings: recipe.servings,
    prepType: recipe.prepType,
    sourceUrl: recipe.sourceUrl,
    tags: parseTags(recipe.tagsJson),
    ingredients: parseIngredients(recipe.ingredientsJson),
    steps: parseSteps(recipe.stepsJson),
    nutrition: nutrition?.perServing ?? null,
  };

  return (
    <div>
      <Link href="/recipes" className="text-sm text-slate-500 hover:text-slate-700">
        ← Back to booklet
      </Link>
      {recipe.sourceUrl && (
        <p className="mt-2 text-xs text-slate-400">
          Imported from{" "}
          <a
            href={recipe.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-slate-600"
          >
            {recipe.sourceUrl}
          </a>
        </p>
      )}
      <RecipeEditor initial={initial} />
    </div>
  );
}
