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
    <main id="customer-home" className="worker-view-enter min-h-svh bg-[#06110C] font-[Poppins,system-ui,sans-serif] text-[#F5F5F2]">
      <Suspense fallback={<p className="px-5 py-7 text-sm text-[#C3CBC6]" aria-busy="true">Loading your dashboard…</p>}>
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
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
      <CustomerMarketBrowser markets={markets} unavailable={marketsUnavailable} />

      {user.role === ROLES.USER && (
        <WorkerCard
          application={workerApplication}
          unavailable={workerStatusUnavailable}
        />
      )}
      <div id="profile" className="grid gap-4 sm:grid-cols-2">
        <section aria-labelledby="account-title" className="rounded-2xl border border-white/10 bg-[linear-gradient(145deg,rgba(23,23,23,.94),rgba(11,33,26,.9))] p-5 sm:p-6">
          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#C3CBC6]">Your profile</p>
          <h2 id="account-title" className="mb-2 text-lg font-bold">{user.name || "Your Sahalak account"}</h2>
          <p className="mb-0 text-sm leading-relaxed text-[#C3CBC6]">Use this account to explore markets. If your worker application is approved, you can switch to the worker view without another login.</p>
        </section>
        <aside aria-labelledby="browse-tip-title" className="rounded-2xl border border-white/10 bg-[#101915]/90 p-5 sm:p-6">
          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#C3CBC6]">Helpful tip</p>
          <h2 id="browse-tip-title" className="mb-2 text-lg font-bold">Browse by market</h2>
          <p className="mb-0 text-sm leading-relaxed text-[#C3CBC6]">Market pages show approved shops with confirmed locations. Shop listings depend on what is currently available in each market.</p>
        </aside>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-[#AEB9B2]">
        <p className="mb-0">Sahalak · Local markets, made easier.</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-4">
          <Link href="/markets" className="rounded-sm text-[#C3CBC6] underline-offset-4 hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Browse markets</Link>
          <Link href="#customer-home" className="rounded-sm text-[#C3CBC6] underline-offset-4 hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Back to top</Link>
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
      className="rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.95))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#C3CBC6]">Worker profile</p>
          <h2 id="worker-card-title" className="mb-0 text-lg font-bold">{title}</h2>
        </div>
        {application && <span className={`inline-flex min-h-8 items-center rounded-full border px-3 text-[11px] font-semibold capitalize ${application.status === "approved" ? "border-[#76B889]/30 bg-[#76B889]/10 text-[#B9E4C5]" : application.status === "rejected" || application.status === "suspended" ? "border-[#ffb6ae]/25 bg-[#A31C1B]/10 text-[#ffd2cc]" : "border-white/15 bg-white/[.04] text-[#C3CBC6]"}`}>{application.status}</span>}
      </div>
      <p className="mb-4 max-w-2xl text-sm leading-relaxed text-[#C3CBC6]">
        {description}
      </p>
      {linkLabel && (
        <Link
          href="/worker/activate"
          className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-5 text-sm font-semibold text-[#F5F5F2] no-underline transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none"
        >
          {linkLabel}
        </Link>
      )}
      {application?.status === "approved" && (
        <Link
          href="/worker/dashboard"
          className="ml-2 inline-flex min-h-11 items-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white no-underline transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none"
        >
          Switch to worker view
        </Link>
      )}
    </section>
  );
}
