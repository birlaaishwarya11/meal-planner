import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  addPerson,
  createHousehold,
  deleteHousehold,
  deletePerson,
} from "./actions";

export default async function HouseholdPage() {
  const user = await requireUser();
  const households = await prisma.household.findMany({
    where: { ownerId: user.id },
    include: { members: { orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Household</h1>
      </div>
      <p className="mt-1 text-slate-500">
        Each person can have their own calorie, macro, and micronutrient targets
        and portion size.
      </p>

      <div className="mt-6 space-y-6">
        {households.map((household) => (
          <section
            key={household.id}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                {household.name}
              </h2>
              {households.length > 1 && (
                <form action={deleteHousehold}>
                  <input type="hidden" name="householdId" value={household.id} />
                  <button
                    type="submit"
                    className="text-sm text-red-500 hover:text-red-700"
                  >
                    Delete household
                  </button>
                </form>
              )}
            </div>

            {household.members.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No people in this household yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {household.members.map((person) => (
                  <li
                    key={person.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div>
                      <div className="font-medium text-slate-800">
                        {person.name}
                      </div>
                      <div className="text-sm text-slate-500">
                        {person.calorieTarget ?? "—"} kcal ·{" "}
                        {person.proteinTarget ?? "—"}g protein · portion ×
                        {person.portionFactor}
                        {person.restrictions ? ` · ${person.restrictions}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/household/${person.id}`}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit targets
                      </Link>
                      <form action={deletePerson}>
                        <input type="hidden" name="personId" value={person.id} />
                        <button
                          type="submit"
                          className="text-sm text-red-500 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form
              action={addPerson}
              className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4"
            >
              <input type="hidden" name="householdId" value={household.id} />
              <input
                type="text"
                name="name"
                required
                placeholder="Add a person (e.g. Sam)"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Add person
              </button>
            </form>
          </section>
        ))}
      </div>

      <form
        action={createHousehold}
        className="mt-6 flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-4"
      >
        <input
          type="text"
          name="name"
          placeholder="New household name (e.g. Beach house)"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Add household
        </button>
      </form>
    </div>
  );
}
