import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { getWorkerDashboard, WorkerDashboardError } from "@/app/lib/worker/dashboard";
import { WorkerDashboardMobileNav, WorkerDashboardSidebar, WorkerDashboardTopbar } from "@/app/worker/dashboard/WorkerDashboardNavigation";
import WorkerDashboardLivePanels from "@/app/worker/dashboard/WorkerDashboardLivePanels";

export const metadata = { title: "Worker dashboard | Sahalak" };

export default function WorkerDashboardPage() {
  return (
    <main className="worker-view-enter min-h-svh bg-[#06110C] font-[Poppins,system-ui,sans-serif] text-[#F5F5F2]">
      <Suspense fallback={<p className="px-5 py-7 text-sm text-[#C3CBC6]" aria-busy="true">Loading your worker view…</p>}>
        <WorkerDashboardContent />
      </Suspense>
    </main>
  );
}

async function WorkerDashboardContent() {
  await connection();
  const user = await requireRole(ROLES.USER, { callbackUrl: "/worker/dashboard" });
  let data;
  try {
    data = await getWorkerDashboard(user.id);
  } catch (error) {
    if (error instanceof WorkerDashboardError && (error.status === 403 || error.status === 404)) redirect("/worker/activate");
    console.error("Worker dashboard load failed", { name: error?.name, code: error?.code });
    return (
      <section className="rounded-2xl border border-white/15 bg-[#171717]/90 p-5 shadow-xl sm:p-7">
        <h1 className="mb-2 text-2xl font-bold">Worker dashboard unavailable</h1>
        <p role="alert" className="mb-5 text-sm leading-relaxed text-[#C3CBC6]">We could not load your worker information right now. Your customer view is still available.</p>
        <Link href="/dashboard/Home" className="inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4 text-sm font-semibold text-[#F5F5F2] no-underline hover:bg-white/[.06]">Go to customer view</Link>
      </section>
    );
  }

  return (
    <div className="mx-auto grid min-h-svh max-w-[1680px] lg:grid-cols-[236px_minmax(0,1fr)]">
      <WorkerDashboardSidebar name={user.name} />
      <div className="min-w-0 pb-20 lg:pb-8">
        <WorkerDashboardTopbar name={user.name} />
        <div className="mx-auto grid max-w-6xl gap-7 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
      <section className="relative overflow-hidden rounded-[26px] border border-white/15 bg-[linear-gradient(125deg,rgba(23,23,23,.96),rgba(6,17,12,.94)_65%,rgba(97,23,21,.78))] p-6 shadow-[0_18px_50px_rgba(0,0,0,.28)] sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[.19em] text-[#C3CBC6]">Your worker space</p>
          <h1 className="mb-2 max-w-xl text-3xl font-extrabold leading-tight tracking-[-.04em] sm:text-4xl">Find your next shift.</h1>
          <p className="mb-5 max-w-xl text-sm leading-relaxed text-[#C3CBC6]">{user.name ? `Good to see you, ${user.name.split(/\s+/)[0]}. ` : "Good to see you. "}See matching requests and keep track of the applications you have sent.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/worker/inbox" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white no-underline transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none">View matching requests <span aria-hidden="true" className="ml-2">→</span></Link>
            <Link href="/dashboard/Home" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/20 px-4 text-sm font-semibold text-[#F5F5F2] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]">Switch to customer view</Link>
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 size-64 rotate-12 rounded-[44px] border border-white/10 bg-white/[.025] sm:right-4 sm:top-0" />
      </section>

      <WorkerDashboardLivePanels initialData={data} />

      <section aria-labelledby="how-title" className="rounded-2xl border border-white/15 bg-[linear-gradient(135deg,rgba(23,23,23,.94),rgba(6,17,12,.92))] p-5 shadow-[0_12px_34px_rgba(0,0,0,.16)] sm:p-6">
        <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#C3CBC6]">How it works</p>
        <h2 id="how-title" className="mb-4 text-lg font-bold">A simple way to find nearby shifts.</h2>
        <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-3">{[
          ["01", "Choose your markets and work types."],
          ["02", "Browse matching requests from approved shops."],
          ["03", "Apply and follow your application status here."],
        ].map(([number, copy]) => <li key={number} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[.06] font-mono text-[10px] text-[#F0A19C]">{number}</span><p className="mb-0 pt-1 text-sm leading-relaxed text-[#C3CBC6]">{copy}</p></li>)}</ol>
      </section>
        </div>
        <WorkerDashboardMobileNav />
      </div>
    </div>
  );
}
