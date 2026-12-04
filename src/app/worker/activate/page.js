import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole, ROLES } from "@/app/lib/auth/require-role";
import { sql } from "@/app/lib/db";
import { getWorkerPreferences } from "@/app/lib/worker/preferences";
import WorkerActivationForm from "./WorkerActivationForm";
import WorkerPreferencesForm from "./WorkerPreferencesForm";

export const metadata = {
  title: "Become a worker | Sahalak",
  description: "Apply for worker activation using your Sahalak account.",
};

export default function WorkerActivationPage() {
  return (
    <main className="min-h-svh bg-[#06110C] px-4 py-7 font-[Poppins,system-ui,sans-serif] text-[#F5F5F2] sm:px-7 sm:py-9">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard/Home"
          className="inline-flex min-h-11 items-center rounded-xl border border-white/15 bg-[#101915] px-4 text-sm font-semibold text-[#F5F5F2] no-underline transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none"
        >
          Switch to customer view
        </Link>

        <Suspense
          fallback={
            <p className="mt-6 text-sm text-[#C3CBC6]" aria-busy="true">
              Loading your application…
            </p>
          }
        >
          <ActivationContent />
        </Suspense>
      </div>
    </main>
  );
}

async function ActivationContent() {
  await connection();

  // The role is read from the database by requireRole, not from client state.
  const user = await requireRole(ROLES.USER, {
    callbackUrl: "/worker/activate",
  });

  let application;
  let workerPreferences;

  try {
    [application] = await sql`
      select status, full_name, phone, rejection_reason
      from worker_profiles
      where user_id = ${user.id}
      limit 1
    `;
    if (application?.status === "approved") {
      workerPreferences = await getWorkerPreferences(user.id);
    }
  } catch (error) {
    console.error("Could not load worker application", {
      name: error?.name,
      code: error?.code,
    });

    return (
      <section
        className="mt-6 rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5"
        aria-labelledby="unavailable-title"
      >
        <h1 id="unavailable-title" className="mb-2 text-2xl font-bold">
          Worker activation
        </h1>
        <p role="alert" className="mb-0 text-sm leading-relaxed text-[#C3CBC6]">
          Your application status is unavailable right now. Please try again later.
        </p>
      </section>
    );
  }

  const status = application?.status;

  return (
    <div className="mt-6">
      <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#C3CBC6]">
        Your customer account
      </p>
      <h1 className="mb-2 text-3xl font-extrabold tracking-tight">
        Become a worker
      </h1>
      <p className="mb-6 max-w-xl text-sm leading-relaxed text-[#C3CBC6]">
        Apply using your existing Sahalak account. You do not need a separate
        worker login.
      </p>

      {!application && <WorkerActivationForm initialName={user.name || ""} />}

      {status === "pending" && (
        <StatusCard
          label="Pending review"
          title="Your application is being reviewed"
        >
          <p>
            An admin will review your document. You can return to this page to
            check your status.
          </p>
        </StatusCard>
      )}

      {status === "approved" && (
        <>
          <StatusCard label="Approved" title="Your worker application is approved">
            <p>Choose your preferred markets and work types, and set whether matching alerts should be paused.</p>
            <Link href="/worker/inbox" className="inline-flex min-h-11 items-center rounded-xl bg-[#A31C1B] px-4 font-semibold text-white no-underline transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none">Open worker inbox</Link>
          </StatusCard>
          <div className="mt-5">
            <WorkerPreferencesForm initialPreferences={workerPreferences} />
          </div>
        </>
      )}

      {status === "rejected" && (
        <>
          <StatusCard label="Not approved" title="Your application was rejected">
            {application.rejectionReason ? (
              <p>
                <strong className="text-[#F5F5F2]">Reason: </strong>
                {application.rejectionReason}
              </p>
            ) : (
              <p>No rejection reason is available. Please contact support.</p>
            )}
            <p className="mt-2">You can submit a new application below.</p>
          </StatusCard>

          <div className="mt-5">
            <WorkerActivationForm
              initialName={application.fullName || user.name || ""}
              initialPhone={application.phone || ""}
            />
          </div>
        </>
      )}

      {status === "suspended" && (
        <StatusCard label="Suspended" title="Worker access is suspended">
          <p>
            Your customer account remains available, but worker access is
            currently suspended. Please contact support if you need help.
          </p>
        </StatusCard>
      )}

      {application &&
        !["pending", "approved", "rejected", "suspended"].includes(status) && (
          <StatusCard label="Unavailable" title="Status unavailable">
            <p>
              We could not display your application status. Please try again
              later.
            </p>
          </StatusCard>
        )}
    </div>
  );
}

function StatusCard({ label, title, children }) {
  return (
    <section className="rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5">
      <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#C3CBC6]">
        {label}
      </p>
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      <div className="text-sm leading-relaxed text-[#C3CBC6]">
        {children}
      </div>
    </section>
  );
}
