import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { getOwnerShopSummary } from "@/app/lib/shops/owner-status";
import ShopStatusCard from "@/app/components/ShopStatusCard";

export const metadata = { title: "Dashboard | Sahalak" };

export default function DashboardHomePage({ searchParams }) {
  return (
    <main className="min-h-svh bg-[#090907] px-4 py-8 text-[#F5F3EF] sm:px-7 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <Suspense fallback={<p className="text-sm text-[#F5F3EF]/55" aria-busy="true">Loading your dashboard…</p>}>
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function DashboardContent({ searchParams }) {
  await connection();
  const user = await requireRole([], { callbackUrl: "/dashboard/Home" }); // any signed-in user
  const params = await searchParams;

  const isOwner = user.role === ROLES.OWNER;
  const shop = isOwner ? await getOwnerShopSummary(user.id) : null;

  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[.2em] text-[#B99D73]">Dashboard</p>
      <h1 className="mb-6 text-3xl font-extrabold tracking-tighter">Welcome{user.name ? `, ${user.name}` : ""}</h1>

      {isOwner ? <ShopStatusCard shop={shop} justSubmitted={params?.shop === "setup-complete"} justUpdated={params?.shop === "updated"} /> : null}

      {user.role === ROLES.ADMIN ? (
        <section aria-label="Admin" className="rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5">
          <h2 className="mb-1 text-lg font-bold">Admin tools</h2>
          <p className="mb-4 text-sm text-[#F5F3EF]/60">Review new shops and manage markets.</p>
          <Link href="/admin/shops" className="inline-flex h-11 items-center rounded-xl bg-[#B99D73] px-5 text-sm font-bold text-[#090907] no-underline hover:bg-[#cfb894]">Open admin</Link>
        </section>
      ) : null}

      {user.role === ROLES.USER ? (
        <section aria-label="Get started" className="rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5">
          <h2 className="mb-1 text-lg font-bold">Run a shop?</h2>
          <p className="mb-4 text-sm text-[#F5F3EF]/60">Add your shop so customers and workers can find it.</p>
          <Link href="/owner/setup" className="inline-flex h-11 items-center rounded-xl bg-[#B99D73] px-5 text-sm font-bold text-[#090907] no-underline hover:bg-[#cfb894]">Set up your shop</Link>
        </section>
      ) : null}
    </div>
  );
}