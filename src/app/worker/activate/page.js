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
import WorkerDateOfBirthPrompt from "./WorkerDateOfBirthPrompt";
import WorkerActivationIllustration from "./WorkerActivationIllustration";
import { ageOnDate, WORKER_MAX_AGE, WORKER_MIN_AGE } from "@/app/lib/validation/age";

export const metadata = {
  title: "Become a worker | Sahalak",
  description: "Apply for worker activation using your Sahalak account.",
};

export default function WorkerActivationPage() {
  return (
    <main className="worker-activation-root relative min-h-svh overflow-hidden bg-[#06070a] px-4 py-6 font-[DM_Sans,system-ui,sans-serif] text-[#efedef] sm:px-7 sm:py-8">
      <style>{`.worker-activation-root{background-image:radial-gradient(ellipse at 10% 20%,rgba(91,59,43,.39),transparent 38%),radial-gradient(ellipse at 95% 90%,rgba(12,30,60,.54),transparent 38%)}.worker-activation-root :is(h1,h2,h3){font-family:Manrope,"DM Sans",system-ui,sans-serif}.worker-activation-root :where(a,button,input,select,textarea):focus-visible{outline:3px solid #d4ff19;outline-offset:3px}.worker-activation-root .worker-option:has(input:checked){border-color:#6ca4ff;background:rgba(36,71,127,.35)}`}</style>

      <header className="relative z-10 mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 border-b border-white/10">
        <div className="flex min-w-0 items-center gap-3"><span aria-hidden="true" className="grid size-[34px] shrink-0 place-items-center rounded-[11px] bg-[#d4ff19] text-sm font-extrabold text-[#14170b]">S</span><span className="font-[Manrope,system-ui,sans-serif] text-lg font-extrabold tracking-[-.035em]">Sahalak</span></div>
        <span className="max-w-[50%] text-right text-xs font-semibold text-[#d2c6c6]">Worker profile · Preferences</span>
      </header>

      <div className="relative mx-auto max-w-6xl">
        <Link
          href="/dashboard/Home"
          className="group inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#d2c6c6] no-underline transition-colors hover:text-[#d4ff19]"
        >
          <svg className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/>
          </svg>
          Customer dashboard
        </Link>

        <div className="mt-6 grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
        <div className="min-w-0">
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-4 w-32 animate-pulse rounded-full bg-white/10" />
              <div className="h-10 w-64 animate-pulse rounded-2xl bg-white/10" />
              <div className="h-5 w-80 animate-pulse rounded-full bg-white/10" />
            </div>
          }
        >
          <ActivationContent />
        </Suspense>
        </div>
        <WorkerActivationIllustration />
        </div>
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
      select status, full_name, phone, rejection_reason,
             to_char(date_of_birth, 'YYYY-MM-DD') as date_of_birth
      from worker_profiles
      where user_id = ${user.id}
      limit 1
    `;
    if (application?.status === "approved" && application.dateOfBirth) {
      workerPreferences = await getWorkerPreferences(user.id);
    }
  } catch (error) {
    console.error("Could not load worker application", {
      name: error?.name,
      code: error?.code,
    });

    return (
      <section
        className="overflow-hidden rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]"
        aria-labelledby="unavailable-title"
      >
        <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#d2c6c6]">
          Worker activation
        </p>
        <h1 id="unavailable-title" className="mb-2 text-2xl font-bold tracking-tight">
          Temporarily unavailable
        </h1>
        <p role="alert" className="text-sm leading-relaxed text-[#d2c6c6]">
          Your application status is unavailable right now. Please try again later.
        </p>
      </section>
    );
  }

  const status = application?.status;
  const needsDateOfBirth = Boolean(application && !application.dateOfBirth && status !== "rejected");
  const workerAge = application?.dateOfBirth ? ageOnDate(application.dateOfBirth) : null;
  const workerAgeEligible = workerAge !== null && workerAge >= WORKER_MIN_AGE && workerAge <= WORKER_MAX_AGE;

  return (
    <div>
      <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[.16em] text-[#d2c6c6]">
        Your customer account
      </p>
      <h1 className="mb-3 text-[clamp(42px,9vw,75px)] font-extrabold leading-[1.06] tracking-[-.055em]">
        Become a worker
      </h1>
      <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-[#d2c6c6]">
        Apply using your existing Sahalak account. You do not need a separate
        worker login.
      </p>

      {needsDateOfBirth && <WorkerDateOfBirthPrompt />}

      {application && !needsDateOfBirth && <WorkerProfilePhoto />}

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
            {needsDateOfBirth ? <p>Add your date of birth above to restore worker access.</p> : !workerAgeEligible ? <p>Your saved date of birth is outside the worker eligibility range ({WORKER_MIN_AGE}–{WORKER_MAX_AGE}). Worker access is paused. Contact support if your date of birth is incorrect.</p> : <>
              <p>Choose your preferred markets and work types, and set whether matching alerts should be paused.</p>
              <Link href="/worker/inbox" className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-[13px] bg-[#d4ff19] px-6 text-sm font-bold text-[#14170b] no-underline transition-colors hover:bg-[#e3ff62]">
                Open worker inbox
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12l-7.5 7.5M21 12H3"/></svg>
              </Link>
            </>}
          </StatusCard>
          {workerAgeEligible && <div className="mt-5">
            <WorkerPreferencesForm initialPreferences={workerPreferences} />
            <WorkerPushControls vapidPublicKey={process.env.VAPID_PUBLIC_KEY || ""} />
          </div>}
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
  clock: "border-[rgba(235,224,220,.21)] text-[#d2c6c6]",
  check: "border-[#6ca4ff]/60 text-[#c8dcff] shadow-[0_0_36px_rgba(36,71,127,.24)]",
  x:     "border-rose-300/35 text-rose-100",
  ban:   "border-amber-300/35 text-amber-100",
  warn:  "border-[rgba(235,224,220,.18)] text-[#d2c6c6]",
};

function StatusCard({ label, icon = "warn", title, children }) {
  const styles = STATUS_STYLES[icon] ?? STATUS_STYLES.warn;
  return (
    <section className={`overflow-hidden rounded-[22px] mt-3 border bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)] ${styles}`}>
      <div className="mb-4 flex items-center gap-2.5">
        <span className="opacity-80">{STATUS_ICON[icon]}</span>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] opacity-80">{label}</p>
      </div>
      <h2 className="mb-3 text-xl font-bold tracking-tight text-[#efedef]">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-[#d2c6c6]">
        {children}
      </div>
    </section>
  );
}
