import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";

export const metadata = { title: "Your dashboard | Sahalak" };

export default function CustomerDashboardPage() {
  return (
    <main className="min-h-svh bg-[#090907] px-4 py-8 text-[#F5F3EF] sm:px-7 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <Suspense fallback={<p className="text-sm text-[#F5F3EF]/55" aria-busy="true">Loading your dashboard…</p>}>
          <CustomerDashboardContent />
        </Suspense>
      </div>
    </main>
  );
}

async function CustomerDashboardContent() {
  await connection();
  const user = await requireRole([], { callbackUrl: "/dashboard/Home" });

  if (user.role === ROLES.OWNER) redirect("/owner/dashboard");
  if (user.role === ROLES.ADMIN) redirect("/admin/shops");

  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[.2em] text-[#B99D73]">Customer dashboard</p>
      <h1 className="mb-2 text-3xl font-extrabold tracking-tighter">Welcome to Sahalak</h1>
      <p className="mb-6 max-w-xl text-sm leading-relaxed text-[#F5F3EF]/65">
        Find local shops and the products you need in your market.
      </p>

      <section aria-label="Explore local shops" className="rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5">
        <h2 className="mb-1 text-lg font-bold">Explore your market</h2>
        <p className="mb-4 text-sm text-[#F5F3EF]/60">Browse markets and discover nearby shops.</p>
        <Link href="/markets" className="inline-flex h-11 items-center rounded-xl bg-[#B99D73] px-5 text-sm font-bold text-[#090907] no-underline hover:bg-[#cfb894]">
          Browse markets
        </Link>
      </section>
    </div>
  );
}
