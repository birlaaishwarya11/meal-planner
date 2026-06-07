import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  PREP_TYPE_BADGE,
  PREP_TYPE_LABELS,
  parseIngredients,
  parseTags,
} from "@/lib/recipe";
import RecipeImporter from "./RecipeImporter";
import { deleteRecipe } from "./actions";

export default async function RecipesPage() {
  const user = await requireUser();
  const households = await prisma.household.findMany({
    where: { ownerId: user.id },
    include: { recipes: { orderBy: { createdAt: "desc" } } },
    orderBy: { createdAt: "asc" },
  });

  const allRecipes = households.flatMap((h) =>
    h.recipes.map((r) => ({ ...r, householdName: h.name })),
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Recipe booklet</h1>
      <p className="mt-1 text-slate-500">
        Every recipe — pasted or imported from a link — stored in one consistent
        format.
      </p>

      {households.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-600">
          Create a household first to start a recipe booklet.{" "}
          <Link href="/household" className="font-medium text-emerald-600 hover:underline">
            Go to Household →
          </Link>
        </div>
      ) : (
        <div className="mt-6">
          <RecipeImporter
            households={households.map((h) => ({ id: h.id, name: h.name }))}
          />
        </div>
      )}

      <div className="mt-8">
        {allRecipes.length === 0 ? (
          <p className="text-sm text-slate-500">
            No recipes yet. Import your first one above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {allRecipes.map((r) => {
              const tags = parseTags(r.tagsJson);
              const ingCount = parseIngredients(r.ingredientsJson).length;
              return (
                <div
                  key={r.id}
                  className="flex flex-col rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/recipes/${r.id}`}
                      className="font-semibold text-slate-800 hover:text-emerald-700"
                    >
                      {r.name}
                    </Link>
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
                        PREP_TYPE_BADGE[r.prepType] ?? "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {PREP_TYPE_LABELS[r.prepType] ?? r.prepType}
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {r.servings} serving{r.servings === 1 ? "" : "s"} · {ingCount}{" "}
                    ingredient{ingCount === 1 ? "" : "s"}
                    {households.length > 1 ? ` · ${r.householdName}` : ""}
                  </div>
                  {tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {tags.slice(0, 6).map((t) => (
                        <span
                          key={t}
                          className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3">
                    <Link
                      href={`/recipes/${r.id}`}
                      className="text-sm font-medium text-emerald-600 hover:underline"
                    >
                      View
                    </Link>
                    <form action={deleteRecipe}>
                      <input type="hidden" name="recipeId" value={r.id} />
                      <button
                        type="submit"
                        className="text-sm text-red-500 hover:text-red-700"
                      >
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
