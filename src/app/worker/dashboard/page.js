import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { getWorkerDashboard, WorkerDashboardError } from "@/app/lib/worker/dashboard";
import { WorkerDashboardMobileNav, WorkerDashboardSidebar, WorkerDashboardTopbar } from "@/app/worker/dashboard/WorkerDashboardNavigation";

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

      <section aria-label="Your activity summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          [data.preferences.matchingRequestCount, "Matching requests", "Currently open and matched to your preferences"],
          [data.preferences.applicationCount, "Applications", "Your saved application history"],
          [data.preferences.markets.length, "Selected markets", "Markets in your worker preferences"],
        ].map(([value, label, detail]) => <article key={label} className="min-w-0 rounded-2xl border border-white/10 bg-[linear-gradient(145deg,rgba(23,23,23,.94),rgba(11,33,26,.92))] p-4 sm:p-5">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.12em] text-[#AEB9B2]">{label}</p>
          <p className="mb-1 text-2xl font-bold tracking-tight text-[#F5F5F2]">{value}</p>
          <p className="mb-0 text-[11px] leading-relaxed text-[#AEB9B2]">{detail}</p>
        </article>)}
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,.8fr)]">
        <section aria-labelledby="requests-title" className="min-w-0 rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#C3CBC6]">Your inbox</p><h2 id="requests-title" className="mb-0 text-xl font-bold">Matching requests</h2></div>
            <Link href="/worker/inbox" className="inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-[#F0A19C] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">View all <span aria-hidden="true" className="ml-1">→</span></Link>
          </div>
          {data.requests.length === 0 ? <div className="rounded-xl border border-white/10 bg-[#06110C]/65 p-5"><p className="mb-1 text-sm font-semibold text-[#F5F5F2]">Nothing here just yet.</p><p className="mb-0 text-sm leading-relaxed text-[#C3CBC6]">New requests will appear when an approved shop needs help in one of your selected markets and work types.</p></div> : (
            <ul className="m-0 grid list-none gap-3 p-0">{data.requests.map((request) => <li key={request.id} className="min-w-0 rounded-xl border border-white/10 bg-[#06110C]/65 p-4 transition-colors hover:border-white/20 motion-reduce:transition-none sm:p-5">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><p className="mb-1 font-mono text-[10px] text-[#AEB9B2]">{request.marketName} · {request.city}</p><h3 className="mb-0 break-words text-base font-bold">{request.role}</h3></div>
                <p className="mb-0 shrink-0 rounded-lg border border-white/10 bg-white/[.04] px-2.5 py-1.5 text-xs font-bold text-[#F5F5F2]">₹{request.payInr}<span className="ml-1 font-medium text-[#AEB9B2]">/ shift</span></p>
              </div>
              <p className="mb-3 break-words text-xs leading-relaxed text-[#C3CBC6]">{request.shopName} <span aria-hidden="true">·</span> {String(request.shiftDate).slice(0, 10)} <span aria-hidden="true">·</span> {String(request.startTime).slice(0, 5)}–{String(request.endTime).slice(0, 5)} <span aria-hidden="true">·</span> {request.workersNeeded} {request.workersNeeded === 1 ? "worker" : "workers"}</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {request.applicationStatus ? <span className="inline-flex rounded-full border border-[#A31C1B]/40 bg-[#A31C1B]/15 px-2.5 py-1 text-[10px] font-semibold capitalize text-[#F0A19C]">{request.applicationStatus}</span> : <span className="text-[10px] text-[#AEB9B2]">Matched to your preferences</span>}
                <Link href="/worker/inbox" className="inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-semibold text-[#F0A19C] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Review request <span aria-hidden="true" className="ml-1">→</span></Link>
              </div>
            </li>)}</ul>
          )}
        </section>

        <aside className="grid min-w-0 gap-5">
          <section aria-labelledby="preferences-title" className="rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.14em] text-[#C3CBC6]">Work profile</p><h2 id="preferences-title" className="mb-0 text-lg font-bold">Your preferences</h2></div><Link href="/worker/activate" className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-[#F0A19C] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Edit</Link></div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#76B889]/25 bg-[#76B889]/10 px-3 py-1.5 text-[10px] font-semibold text-[#B9E4C5]"><span aria-hidden="true" className="size-1.5 rounded-full bg-[#76B889]" />Approved worker</p>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#C3CBC6]">Markets</p>
            <p className="mb-4 text-sm leading-relaxed">{data.preferences.markets.length ? data.preferences.markets.join(", ") : "Choose your markets to get matched."}</p>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#C3CBC6]">Work types</p>
            <p className="mb-4 text-sm leading-relaxed">{data.preferences.workTypes.length ? data.preferences.workTypes.join(", ") : "Choose the work you’re interested in."}</p>
            <p className="mb-0 rounded-xl border border-white/10 bg-[#06110C]/55 p-3 text-xs text-[#C3CBC6]">Matching alerts are {data.preferences.alertsPaused ? "paused" : "on"}.</p>
          </section>

          <section aria-labelledby="applications-title" className="rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2"><h2 id="applications-title" className="mb-0 text-lg font-bold">Your applications</h2><Link href="/worker/applications" className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-[#F0A19C] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">View all</Link></div>
            {data.applications.length === 0 ? <p className="mb-0 text-sm leading-relaxed text-[#C3CBC6]">Applications you send will appear here.</p> : <ul className="m-0 grid list-none gap-3 p-0">{data.applications.map((application) => <li key={application.id} className="border-t border-white/10 pt-3 first:border-0 first:pt-0"><p className="mb-1 break-words text-sm font-semibold">{application.role} · {application.shopName}</p><p className="mb-0 text-xs capitalize text-[#C3CBC6]">{application.status} · {String(application.shiftDate).slice(0, 10)}</p></li>)}</ul>}
          </section>
        </aside>
      </div>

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
