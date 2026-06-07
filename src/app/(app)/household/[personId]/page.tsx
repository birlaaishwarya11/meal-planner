import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { defaultMicroTargets } from "@/lib/nutrition";
import PersonEditor, { type PersonInitial } from "./PersonEditor";

export default async function PersonPage({
  params,
}: {
  params: Promise<{ personId: string }>;
}) {
  const { personId } = await params;
  const user = await requireUser();

  const person = await prisma.person.findUnique({
    where: { id: personId },
    include: { household: { select: { ownerId: true, name: true } } },
  });

  if (!person || person.household.ownerId !== user.id) {
    notFound();
  }

  // Parse stored micro targets, falling back to the FDA Daily Values.
  let micros: Record<string, number> = defaultMicroTargets();
  if (person.microTargetsJson) {
    try {
      const parsed = JSON.parse(person.microTargetsJson);
      if (parsed && typeof parsed === "object") {
        micros = { ...micros, ...parsed };
      }
    } catch {
      // keep defaults
    }
  }

  const initial: PersonInitial = {
    id: person.id,
    name: person.name,
    sex: person.sex ?? "",
    age: person.age ?? null,
    heightCm: person.heightCm ?? null,
    weightKg: person.weightKg ?? null,
    activityLevel: person.activityLevel ?? "",
    goal: person.goal ?? "",
    portionFactor: person.portionFactor,
    calorieTarget: person.calorieTarget ?? null,
    proteinTarget: person.proteinTarget ?? null,
    carbTarget: person.carbTarget ?? null,
    fatTarget: person.fatTarget ?? null,
    fiberTarget: person.fiberTarget ?? null,
    restrictions: person.restrictions ?? "",
    micros,
  };

  return (
    <div>
      <Link
        href="/household"
        className="text-sm text-slate-500 hover:text-slate-700"
      >
        ← Back to household
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">
        {person.name}
        <span className="ml-2 text-base font-normal text-slate-400">
          in {person.household.name}
        </span>
      </h1>
      <PersonEditor initial={initial} />
    </div>
  );
}
