import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole, ROLES } from "@/app/lib/auth/require-role";
import { sql } from "@/app/lib/db";
import { getWorkerPreferences } from "@/app/lib/worker/preferences";
import WorkerActivationForm from "./WorkerActivationForm";
import WorkerPreferencesForm from "./WorkerPreferencesForm";
import WorkerPushControls from "./WorkerPushControls";
import WorkerProfilePhoto from "./WorkerProfilePhoto";

export const metadata = {
  title: "Become a worker | Sahalak",
  description: "Apply for worker activation using your Sahalak account.",
};

export default function WorkerActivationPage() {
  return (
    <main className="relative min-h-svh overflow-hidden bg-[#06110C] px-4 py-8 font-[Poppins,system-ui,sans-serif] text-[#F5F5F2] sm:px-7 sm:py-12">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute left-1/4 top-0 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-emerald-900/25 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[400px] w-[600px] translate-x-1/4 translate-y-1/4 rounded-full bg-teal-900/20 blur-[100px]" />

      <div className="relative mx-auto max-w-2xl">
        <Link
          href="/dashboard/Home"
          className="group inline-flex min-h-10 items-center gap-2 text-sm font-medium text-white/50 no-underline transition-colors hover:text-white/90"
        >
          <svg className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/>
          </svg>
          Customer dashboard
        </Link>

        <Suspense
          fallback={
            <div className="mt-16 space-y-4">
              <div className="h-4 w-32 animate-pulse rounded-full bg-white/10" />
              <div className="h-10 w-64 animate-pulse rounded-2xl bg-white/10" />
              <div className="h-5 w-80 animate-pulse rounded-full bg-white/10" />
            </div>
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
        className="mt-10 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[.06] to-white/[.02] p-6 backdrop-blur-2xl"
        aria-labelledby="unavailable-title"
      >
        <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-white/40">
          Worker activation
        </p>
        <h1 id="unavailable-title" className="mb-2 text-2xl font-bold tracking-tight">
          Temporarily unavailable
        </h1>
        <p role="alert" className="text-sm leading-relaxed text-white/55">
          Your application status is unavailable right now. Please try again later.
        </p>
      </section>
    );
  }

  const status = application?.status;

  return (
    <div className="mt-10">
      <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-white/40">
        Your customer account
      </p>
      <h1 className="mb-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
        Become a worker
      </h1>
      <p className="mb-10 max-w-lg text-sm leading-relaxed text-white/55">
        Apply using your existing Sahalak account. You do not need a separate
        worker login.
      </p>

      {application && <WorkerProfilePhoto />}

      {!application && <WorkerActivationForm initialName={user.name || ""} />}

      {status === "pending" && (
        <StatusCard
          label="Pending review"
          icon="clock"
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
          <StatusCard label="Approved" icon="check" title="Your worker application is approved">
            <p>Choose your preferred markets and work types, and set whether matching alerts should be paused.</p>
            <Link href="/worker/inbox" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-[#0f3b29] px-6 text-sm font-bold text-black no-underline shadow-lg transition-all hover:scale-[1.02] hover:shadow-xl active:scale-100">
              Open worker inbox
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/></svg>
            </Link>
          </StatusCard>
          <div className="mt-5">
            <WorkerPreferencesForm initialPreferences={workerPreferences} />
            <WorkerPushControls vapidPublicKey={process.env.VAPID_PUBLIC_KEY || ""} />
          </div>
        </>
      )}

      {status === "rejected" && (
        <>
          <StatusCard label="Not approved" icon="x" title="Your application was rejected">
            {application.rejectionReason ? (
              <p>
                <strong className="text-white/90">Reason: </strong>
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

      {/* <a class="mt-4 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-white px-6 text-sm font-bold text-black no-underline shadow-lg transition-all hover:scale-[1.02] hover:shadow-xl active:scale-100" href="/worker/inbox">Open worker inbox<svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"></path></svg></a> */}

      {status === "suspended" && (
        <StatusCard label="Suspended" icon="ban" title="Worker access is suspended">
          <p>
            Your customer account remains available, but worker access is
            currently suspended. Please contact support if you need help.
          </p>
        </StatusCard>
      )}

      {application &&
        !["pending", "approved", "rejected", "suspended"].includes(status) && (
          <StatusCard label="Unavailable" icon="warn" title="Status unavailable">
            <p>
              We could not display your application status. Please try again
              later.
            </p>
          </StatusCard>
        )}
    </div>
  );
}

const STATUS_ICON = {
  clock: (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10"/><path strokeLinecap="round" d="M12 6v6l4 2"/>
    </svg>
  ),
  check: (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  ),
  x: (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  ),
  ban: (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>
    </svg>
  ),
  warn: (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
    </svg>
  ),
};

const STATUS_STYLES = {
  clock: "border-white/10 from-white/[.06] to-white/[.02] text-white/60",
  check: "border-emerald-400/20 from-emerald-500/10 to-emerald-600/[.03] text-emerald-300",
  x:     "border-red-400/20    from-red-500/10    to-red-600/[.03]    text-red-300",
  ban:   "border-amber-400/20  from-amber-500/10  to-amber-600/[.03]  text-amber-300",
  warn:  "border-white/10      from-white/[.05]   to-white/[.01]      text-white/50",
};

function StatusCard({ label, icon = "warn", title, children }) {
  const styles = STATUS_STYLES[icon] ?? STATUS_STYLES.warn;
  return (
    <section className={`overflow-hidden rounded-3xl border bg-gradient-to-br p-6 backdrop-blur-2xl ${styles}`}>
      <div className="mb-4 flex items-center gap-2.5">
        <span className="opacity-80">{STATUS_ICON[icon]}</span>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] opacity-80">{label}</p>
      </div>
      <h2 className="mb-3 text-xl font-bold tracking-tight text-white/95">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-white/60">
        {children}
      </div>
    </section>
  );
}
