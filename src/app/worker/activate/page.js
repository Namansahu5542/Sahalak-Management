import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole, ROLES } from "@/app/lib/auth/require-role";
import { sql } from "@/app/lib/db";
import WorkerActivationForm from "./WorkerActivationForm";

export const metadata = {
  title: "Become a worker | Sahalak",
  description: "Apply for worker activation using your Sahalak account.",
};

export default function WorkerActivationPage() {
  return (
    <main className="min-h-svh bg-[#090907] px-4 py-8 text-[#F5F3EF] sm:px-7 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard/Home"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-[#B99D73] no-underline hover:text-[#cfb894]"
        >
          ← Customer dashboard
        </Link>

        <Suspense
          fallback={
            <p className="mt-6 text-sm text-[#F5F3EF]/60" aria-busy="true">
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

  try {
    [application] = await sql`
      select status, full_name, phone, rejection_reason
      from worker_profiles
      where user_id = ${user.id}
      limit 1
    `;
  } catch (error) {
    console.error("Could not load worker application", {
      name: error?.name,
      code: error?.code,
    });

    return (
      <section
        className="mt-6 rounded-2xl border border-[#6C5636]/50 bg-[#6C5636]/10 p-5"
        aria-labelledby="unavailable-title"
      >
        <h1 id="unavailable-title" className="mb-2 text-2xl font-bold">
          Worker activation
        </h1>
        <p role="alert" className="mb-0 text-sm leading-relaxed text-[#F5F3EF]/70">
          Your application status is unavailable right now. Please try again later.
        </p>
      </section>
    );
  }

  const status = application?.status;

  return (
    <div className="mt-6">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[.2em] text-[#B99D73]">
        Your customer account
      </p>
      <h1 className="mb-2 text-3xl font-extrabold tracking-tight">
        Become a worker
      </h1>
      <p className="mb-6 max-w-xl text-sm leading-relaxed text-[#F5F3EF]/65">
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
        <StatusCard label="Approved" title="Your worker application is approved">
          <p>
            You can choose your markets and roles before receiving matching
            requests.
          </p>
        </StatusCard>
      )}

      {status === "rejected" && (
        <>
          <StatusCard label="Not approved" title="Your application was rejected">
            {application.rejectionReason ? (
              <p>
                <strong className="text-[#F5F3EF]">Reason: </strong>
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
    <section className="rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5">
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#B99D73]">
        {label}
      </p>
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      <div className="text-sm leading-relaxed text-[#F5F3EF]/70">
        {children}
      </div>
    </section>
  );
}
