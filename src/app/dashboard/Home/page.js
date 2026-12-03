import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { sql } from "@/app/lib/db";

export const metadata = { title: "Your dashboard | Sahalak" };

export default function CustomerDashboardPage() {
  return (
    <main className="min-h-svh bg-[#090907] px-4 py-8 text-[#F5F3EF] sm:px-7 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <Suspense
          fallback={
            <p className="text-sm text-[#F5F3EF]/55" aria-busy="true">
              Loading your dashboard…
            </p>
          }
        >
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

  let workerApplication;
  let workerStatusUnavailable = false;

  if (user.role === ROLES.USER) {
    try {
      [workerApplication] = await sql`
        select status
        from worker_profiles
        where user_id = ${user.id}
        limit 1
      `;
    } catch (error) {
      console.error("Could not load worker status for dashboard", {
        name: error?.name,
        code: error?.code,
      });
      workerStatusUnavailable = true;
    }
  }

  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[.2em] text-[#B99D73]">
        Customer dashboard
      </p>
      <h1 className="mb-2 text-3xl font-extrabold tracking-tighter">
        Welcome to Sahalak
      </h1>
      <p className="mb-6 max-w-xl text-sm leading-relaxed text-[#F5F3EF]/65">
        Find local shops and the products you need in your market.
      </p>

      <section
        aria-label="Explore local shops"
        className="rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5"
      >
        <h2 className="mb-1 text-lg font-bold">Explore your market</h2>
        <p className="mb-4 text-sm text-[#F5F3EF]/60">
          Browse markets and discover nearby shops.
        </p>
        <Link
          href="/markets"
          className="inline-flex h-11 items-center rounded-xl bg-[#B99D73] px-5 text-sm font-bold text-[#090907] no-underline hover:bg-[#cfb894]"
        >
          Browse markets
        </Link>
      </section>

      {user.role === ROLES.USER && (
        <WorkerCard
          application={workerApplication}
          unavailable={workerStatusUnavailable}
        />
      )}
    </div>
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
    </section>
  );
}
