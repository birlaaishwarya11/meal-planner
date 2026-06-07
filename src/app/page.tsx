import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Meal planning for the whole household
        </h1>
        <p className="mt-6 text-lg text-slate-600">
          Set per-person calorie, macro, and micronutrient targets, scale
          portions to each person, and build a plan that actually fits everyone
          at the table. Targets are grounded in official FDA Daily Values — not
          made-up numbers.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link
            href="/signup"
            className="rounded-lg bg-emerald-600 px-6 py-3 font-medium text-white shadow-sm transition hover:bg-emerald-700"
          >
            Get started
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Log in
          </Link>
        </div>
        <p className="mt-8 text-sm text-slate-400">
          Phase 1: household profiles &amp; nutrition targets. Coming next:
          recipe booklet, weekend-prep → weekday-assembly, shopping lists.
        </p>
      </div>
    </main>
  );
}
