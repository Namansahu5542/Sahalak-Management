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
  const [markets, workerApplication] = await Promise.all([
    getMarkets(),
    workerApplicationRequest,
  ]);

  return (
    <CustomerDashboardNavigation name={user.name} workerStatus={workerApplication?.status}>
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
      <CustomerMarketBrowser markets={markets} />

      {user.role === ROLES.USER && (
        <WorkerCard
          application={workerApplication}
          unavailable={workerStatusUnavailable}
        />
      )}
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
      className="mt-5 rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5"
    >
      <h2 id="worker-card-title" className="mb-1 text-lg font-bold">
        {title}
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-[#F5F3EF]/60">
        {description}
      </p>
      {linkLabel && (
        <Link
          href="/worker/activate"
          className="inline-flex min-h-11 items-center rounded-xl border border-[#B99D73] px-5 text-sm font-bold text-[#B99D73] no-underline hover:bg-[#B99D73]/10"
        >
          {linkLabel}
        </Link>
      )}
      {application?.status === "approved" && (
        <Link
          href="/worker/dashboard"
          className="ml-2 inline-flex min-h-11 items-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white no-underline hover:bg-[#bf2925]"
        >
          Switch to worker view
        </Link>
      )}
    </section>
  );
}
