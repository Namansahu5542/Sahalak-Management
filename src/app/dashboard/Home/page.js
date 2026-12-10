import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { sql } from "@/app/lib/db";
import { getMarkets } from "@/app/lib/markets";
import CustomerDashboardNavigation from "./CustomerDashboardNavigation";
import CustomerMarketBrowser from "./CustomerMarketBrowser";

export const metadata = { title: "Your dashboard | Sahalak" };

export default function CustomerDashboardPage() {
  return (
    <main id="customer-home" className="customer-dashboard-root worker-view-enter min-h-svh bg-[#090a0e] font-[DM_Sans,system-ui,sans-serif] text-[#f3eff0]">
      <style>{`.customer-dashboard-root{--dashboard-panel:linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94) 64%,rgba(30,31,39,.96));--dashboard-border:rgba(235,224,220,.2);background-color:#090a0e;background-image:radial-gradient(ellipse at 10% 20%,rgba(91,59,43,.28),transparent 38%),radial-gradient(ellipse at 95% 90%,rgba(12,30,60,.38),transparent 38%)}.customer-dashboard-root :is(h1,h2,h3){font-family:Manrope,"DM Sans",system-ui,sans-serif}.customer-dashboard-root #profile>section,.customer-dashboard-root #profile>aside{background:var(--dashboard-panel);border-color:var(--dashboard-border)}`}</style>
      <Suspense fallback={<p className="px-5 py-7 text-sm text-[#d2c6c6]" aria-busy="true">Loading your dashboard…</p>}>
        <CustomerDashboardContent />
      </Suspense>
    </main>
  );
}

async function CustomerDashboardContent() {
  await connection();
  const user = await requireRole([], { callbackUrl: "/dashboard/Home" });

  if (user.role === ROLES.OWNER) redirect("/owner/dashboard");
  if (user.role === ROLES.ADMIN) redirect("/admin/shops");

  let workerStatusUnavailable = false;
  const workerApplicationRequest = user.role === ROLES.USER
    ? sql`
        select status
        from worker_profiles
        where user_id = ${user.id}
        limit 1
      `.then(([application]) => application ?? null).catch((error) => {
        console.error("Could not load worker status for dashboard", {
          name: error?.name,
          code: error?.code,
        });
        workerStatusUnavailable = true;
        return null;
      })
    : Promise.resolve(null);
  const marketsRequest = getMarkets().catch((error) => {
    console.error("Could not load active markets for customer dashboard", {
      name: error?.name,
      code: error?.code,
    });
    return null;
  });
  const [loadedMarkets, workerApplication] = await Promise.all([
    marketsRequest,
    workerApplicationRequest,
  ]);
  const marketsUnavailable = loadedMarkets === null;
  const markets = loadedMarkets ?? [];

  return (
    <CustomerDashboardNavigation name={user.name} workerStatus={workerApplication?.status}>
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-7 sm:px-7 sm:py-8 lg:px-9">
      <CustomerMarketBrowser markets={markets} unavailable={marketsUnavailable} />

      {user.role === ROLES.USER && (
          <WorkerCard
            application={workerApplication}
            unavailable={workerStatusUnavailable}
          />
      )}
      <div id="profile" className="grid gap-4 sm:grid-cols-2">
        <section aria-labelledby="account-title" className="rounded-2xl border border-white/10 bg-[#17181c] p-5 sm:p-6">
          <p className="mb-2 font-mono text-[11px] font-medium text-[#aaa8a2]">Your profile</p>
          <h2 id="account-title" className="mb-3 text-lg font-semibold">{user.name || "Your Sahalak account"}</h2>
          <p className="mb-0 text-sm leading-relaxed text-[#d0c4c5]">Use this account to explore markets. If your worker application is approved, you can switch to the worker view without another login.</p>
        </section>
        <aside aria-labelledby="browse-tip-title" className="rounded-2xl border border-white/10 bg-[#17181c] p-5 sm:p-6">
          <p className="mb-2 font-mono text-[11px] font-medium text-[#aaa8a2]">Helpful tip</p>
          <h2 id="browse-tip-title" className="mb-3 text-lg font-semibold">Browse by market</h2>
          <p className="mb-0 text-sm leading-relaxed text-[#d0c4c5]">Market pages show approved shops with confirmed locations. Shop listings depend on what is currently available in each market.</p>
        </aside>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#aaa8a2]">
        <p className="mb-0">Sahalak · Local markets, made easier.</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-4">
          <Link href="/markets" className="rounded-sm text-[#d2c6c6] underline-offset-4 hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">Browse markets</Link>
          <Link href="#customer-home" className="rounded-sm text-[#d2c6c6] underline-offset-4 hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">Back to top</Link>
        </nav>
      </footer>
    </div>
    </CustomerDashboardNavigation>
  );
}

function WorkerCard({ application, unavailable }) {
  let title = "Become a worker";
  let description =
    "Apply for worker activation using your existing customer account.";
  let linkLabel = "Become a worker";

  if (unavailable) {
    title = "Worker activation unavailable";
    description =
      "Your worker status is unavailable right now. Please try again later.";
    linkLabel = null;
  } else if (application) {
    title = "Worker application";

    switch (application.status) {
      case "pending":
        description = "Your application is pending admin review.";
        linkLabel = "View application status";
        break;
      case "approved":
        description = "Your worker application is approved.";
        linkLabel = "View application status";
        break;
      case "rejected":
        description =
          "Your application was rejected. You can review the reason and apply again.";
        linkLabel = "View status and reapply";
        break;
      case "suspended":
        description = "Your worker access is currently suspended.";
        linkLabel = "View application status";
        break;
      default:
        description = "Your application status is unavailable right now.";
        linkLabel = "View application status";
    }
  }

  return (
    <section
      id="worker"
      aria-labelledby="worker-card-title"
      className="rounded-2xl border border-[rgba(235,224,220,.2)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#d2c6c6]">Worker profile</p>
          <h2 id="worker-card-title" className="mb-0 text-lg font-bold">{title}</h2>
        </div>
        {application && <span className={`inline-flex min-h-8 items-center rounded-full border px-3 text-[11px] font-semibold capitalize ${application.status === "approved" ? "border-[#72a9ff]/60 bg-[#24477f] text-white" : application.status === "rejected" || application.status === "suspended" ? "border-rose-300/30 bg-rose-950/55 text-rose-100" : "border-white/15 bg-white/[.04] text-[#d0c4c5]"}`}>{application.status}</span>}
      </div>
      <p className="mb-4 max-w-2xl text-sm leading-relaxed text-[#d0c4c5]">
        {description}
      </p>
      {linkLabel && (
        <Link
          href="/worker/activate"
          className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-5 text-sm font-semibold text-[#efedef] no-underline transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none"
        >
          {linkLabel}
        </Link>
      )}
      {application?.status === "approved" && (
        <Link
          href="/worker/dashboard"
          className="ml-2 inline-flex min-h-11 items-center dashitem rounded-[13px] bg-[#d4ff19] px-5 text-sm font-bold text-[#11130a] no-underline transition-colors hover:bg-[#e3ff62] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none"
        >
          Switch to worker view
        </Link>
      )}
    </section>
  );
}
