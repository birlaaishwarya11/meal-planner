import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const user = await requireUser();
  const households = await prisma.household.findMany({
    where: { ownerId: user.id },
    include: { _count: { select: { members: true, recipes: true } } },
    orderBy: { createdAt: "asc" },
  });

  const totalPeople = households.reduce((sum, h) => sum + h._count.members, 0);
  const totalRecipes = households.reduce((sum, h) => sum + h._count.recipes, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
      <p className="mt-1 text-slate-500">
        Welcome{user.name ? `, ${user.name}` : ""}. Here&apos;s your household at a
        glance.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-3xl font-bold text-emerald-600">
            {households.length}
          </div>
          <div className="mt-1 text-sm text-slate-500">
            {households.length === 1 ? "Household" : "Households"}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-3xl font-bold text-emerald-600">{totalPeople}</div>
          <div className="mt-1 text-sm text-slate-500">
            {totalPeople === 1 ? "Person" : "People"} with targets
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-3xl font-bold text-emerald-600">{totalRecipes}</div>
          <div className="mt-1 text-sm text-slate-500">
            {totalRecipes === 1 ? "Recipe" : "Recipes"} in your booklet
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/household"
          className="flex flex-col justify-center rounded-xl border border-emerald-200 bg-emerald-50 p-5 transition hover:bg-emerald-100"
        >
          <div className="font-semibold text-emerald-800">
            Manage household →
          </div>
          <div className="mt-1 text-sm text-emerald-700">
            Add people, set macros &amp; micros
          </div>
        </Link>
        <Link
          href="/recipes"
          className="flex flex-col justify-center rounded-xl border border-emerald-200 bg-emerald-50 p-5 transition hover:bg-emerald-100"
        >
          <div className="font-semibold text-emerald-800">Recipe booklet →</div>
          <div className="mt-1 text-sm text-emerald-700">
            Import recipes from text or a link
          </div>
        </Link>
      </div>

      {totalPeople === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <p className="text-slate-600">
            No people yet. Add household members and set their nutrition targets
            to get started.
          </p>
          <Link
            href="/household"
            className="mt-3 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Add your first person
          </Link>
        </div>
      )}

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">What&apos;s next</h2>
        <ul className="mt-2 space-y-1 text-sm text-slate-500">
          <li>• Phase 2 — Recipe booklet: paste recipe text or a URL, normalized to one format.</li>
          <li>• Phase 3 — Weekend prep → weekday assembly, themes, freezer backups.</li>
          <li>• Phase 4 — Shopping lists scaled to your household&apos;s portions.</li>
        </ul>
      </div>
    </div>
  );
}
