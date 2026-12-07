"use client";

import Link from "next/link";
import { WORKER_MAX_AGE, WORKER_MIN_AGE } from "@/app/lib/validation/age";
import { useId, useState } from "react";
import { useVisibleTabRefresh } from "@/app/components/useVisibleTabRefresh";

const TABS = [
  { status: "pending", label: "Pending" },
  { status: "approved", label: "Approved" },
  { status: "rejected", label: "Rejected" },
  { status: "suspended", label: "Suspended" },
];

const badgeClass = {
  pending: "border-[#B99D73]/50 bg-[#B99D73]/15 text-[#B99D73]",
  approved: "border-[#8fd19e]/40 bg-[#8fd19e]/10 text-[#8fd19e]",
  rejected: "border-[#ffb2a8]/40 bg-[#ffb2a8]/10 text-[#ffb2a8]",
  suspended: "border-[#ffb2a8]/40 bg-[#ffb2a8]/10 text-[#ffb2a8]",
};

const buttonClass =
  "inline-flex min-h-10 items-center justify-center rounded-xl px-4 text-xs font-bold transition-colors disabled:cursor-wait disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function displayDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

export default function WorkerReviewActions({ status, applications, counts }) {
  const [notice, setNotice] = useState("");
  const [queueApplications, setQueueApplications] = useState(applications);
  const [queueCounts, setQueueCounts] = useState(counts);
  const [query, setQuery] = useState("");
  async function refresh(message = "Review queue refreshed.") {
    setNotice(message);
    try {
      const response = await fetch(`/api/admin/workers?status=${encodeURIComponent(status)}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not refresh the review queue.");
      setQueueApplications(result.applications);
      setQueueCounts(result.counts);
    } catch (error) {
      setNotice(error.message || "Could not refresh the review queue.");
    }
  }

  useVisibleTabRefresh(refresh);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredApplications = normalizedQuery
    ? queueApplications.filter((application) => `${application.fullName || ""} ${application.phone || ""}`.toLocaleLowerCase().includes(normalizedQuery))
    : queueApplications;

  return (
    <div className="grid gap-7 lg:gap-9">
      <section className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[linear-gradient(125deg,rgba(23,23,23,.92),rgba(6,17,12,.86)_65%,rgba(97,23,21,.58))] p-6 shadow-[0_18px_50px_rgba(0,0,0,.2)] sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[.19em] text-[#f0a19c]">Admin workspace&nbsp; / &nbsp;Worker reviews</p>
          <h1 className="mb-2 max-w-xl text-3xl font-extrabold leading-tight tracking-[-.04em] text-[#F5F5F2] sm:text-4xl">Review each application with care.</h1>
          <p className="mb-5 max-w-xl text-sm leading-relaxed text-[#c3cbc6]">Check the application details and private document before deciding. Applicants can see the reason you provide when rejecting.</p>
          <Link href="#review-queue" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white no-underline transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none">Go to review queue <span aria-hidden="true" className="ml-2">↓</span></Link>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 size-64 rotate-12 rounded-[44px] border border-white/10 bg-white/[.025] sm:right-4 sm:top-0" />
      </section>

      <section aria-label="Worker application totals" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Awaiting review", value: queueCounts.pending, mark: "01", color: "text-[#f0a19c]" },
          { label: "Approved", value: queueCounts.approved, mark: "02", color: "text-[#a7d8b3]" },
          { label: "Rejected", value: queueCounts.rejected, mark: "03", color: "text-[#c3cbc6]" },
        ].map((metric) => <article key={metric.label} className="rounded-2xl border border-white/10 bg-[rgba(23,23,23,.68)] p-4 shadow-[0_12px_30px_rgba(0,0,0,.14)] backdrop-blur-xl sm:p-5"><div className="mb-3 flex items-center justify-between"><span className="text-xs text-[#c3cbc6]">{metric.label}</span><span className={`font-mono text-[10px] ${metric.color}`}>{metric.mark}</span></div><p className={`mb-0 text-3xl font-bold tracking-tight ${metric.color}`}>{metric.value}</p></article>)}
      </section>

      <section id="review-queue" aria-labelledby="review-queue-title" className="scroll-mt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div><p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#aebbb3]">Applications</p><h2 id="review-queue-title" className="mb-1 text-2xl font-bold tracking-tight text-[#F5F5F2]">Worker review queue</h2><p className="mb-0 text-xs text-[#c3cbc6]">Review status: <span className="capitalize">{status}</span></p></div>
        </div>
      <nav aria-label="Review status" className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <Link
            key={tab.status}
            href={`/admin/workers?status=${tab.status}`}
            aria-current={tab.status === status ? "page" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none ${
              tab.status === status
                ? "border-[#A31C1B]/70 bg-[#A31C1B]/25 text-white"
                : "border-white/10 bg-white/[.025] text-[#c3cbc6] hover:bg-white/[.07] hover:text-white"
            }`}
          >
            {tab.label}<span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${tab.status === status ? "bg-[#A31C1B]/60 text-white" : "bg-white/[.07] text-[#c3cbc6]"}`}>{queueCounts[tab.status]}</span>
          </Link>
        ))}
      </nav>
      <p role="status" className="sr-only">{notice}</p>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[rgba(23,23,23,.62)] p-3.5 backdrop-blur-xl">
        <label className="grid min-w-0 flex-1 gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#c3cbc6] sm:max-w-sm">Search within {status} applications
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or phone number" className="min-h-10 w-full rounded-xl border border-white/15 bg-[#06110C]/70 px-3 text-sm font-normal normal-case tracking-normal text-[#F5F5F2] outline-none placeholder:text-[#c3cbc6]/55 focus-visible:border-[#f0a19c] focus-visible:ring-2 focus-visible:ring-[#A31C1B]/50" />
        </label>
        <p className="mb-0 text-xs text-[#c3cbc6]" aria-live="polite">{filteredApplications.length} of {queueApplications.length} shown</p>
      </div>
      {queueApplications.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-[rgba(23,23,23,.6)] p-6 text-sm text-[#c3cbc6]">Nothing here right now.</p>
      ) : filteredApplications.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-[rgba(23,23,23,.6)] p-6 text-sm text-[#c3cbc6]">No {status} applications match “{query.trim()}”. Try another name or phone number.</p>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {filteredApplications.map((application) => (
            <WorkerCard key={`${application.userId}-${application.submittedAt}`} application={application} onRefresh={refresh} />
          ))}
        </ul>
      )}
      </section>

      <section aria-label="Review guidance and document privacy" className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-white/10 bg-[rgba(23,23,23,.66)] p-5 backdrop-blur-xl sm:p-6">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#aebbb3]">Your review guide</p>
          <h2 className="mb-4 text-lg font-bold text-[#F5F5F2]">Use the same care for every applicant.</h2>
          <ol className="m-0 grid list-none gap-3 p-0">{[
            ["01", "Review details", "Check the name, phone number and submission date."],
            ["02", "Open only when needed", "Application documents are private. Keep signed links to yourself."],
            ["03", "Explain your decision", "If rejecting, give the applicant a clear reason of at least five characters."],
          ].map(([number, title, copy]) => <li key={number} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[.06] font-mono text-[10px] text-[#f0a19c]">{number}</span><div><h3 className="mb-0.5 text-sm font-semibold text-[#F5F5F2]">{title}</h3><p className="mb-0 text-xs leading-relaxed text-[#c3cbc6]">{copy}</p></div></li>)}</ol>
        </article>
        <div className="grid gap-4">
          <article id="privacy" className="rounded-2xl border border-[#A31C1B]/35 bg-[linear-gradient(145deg,rgba(163,28,27,.18),rgba(23,23,23,.72))] p-5 sm:p-6">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#f0a19c]">Privacy</p>
            <h2 className="mb-2 text-lg font-bold text-[#F5F5F2]">Keep applicant documents private.</h2>
            <p className="mb-0 text-xs leading-relaxed text-[#c3cbc6]">Open a document only for review. Its temporary link can be used by anyone who receives it until it expires.</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-[rgba(23,23,23,.66)] p-5 backdrop-blur-xl sm:p-6">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#aebbb3]">Document retention</p>
            <h2 className="mb-2 text-base font-bold text-[#F5F5F2]">A 30-day deadline is recorded after review.</h2>
            <p className="mb-0 text-xs leading-relaxed text-[#c3cbc6]">Automatic document cleanup is not active yet. The review outcome remains in the system.</p>
          </article>
        </div>
      </section>
    </div>
  );
}

function WorkerCard({ application, onRefresh }) {
  const reasonId = useId();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const canApprove = Boolean(application.dateOfBirth)
    && application.age >= WORKER_MIN_AGE
    && application.age <= WORKER_MAX_AGE;
  const [opening, setOpening] = useState(false);
  const [confirmSuspend, setConfirmSuspend] = useState(false);
  const [error, setError] = useState("");

  async function review(decision) {
    if (busy || (decision === "reject" && reason.trim().length < 5)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/workers/${encodeURIComponent(application.userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(decision === "suspend"
          ? { decision, expectedStatus: "approved", expectedReviewedAt: application.reviewedAtVersion }
          : {
              decision,
              expectedStatus: "pending",
              expectedSubmittedAt: application.submittedAt,
              ...(decision === "reject" ? { reason: reason.trim() } : {}),
            }),
      });
      if (response.status === 409) {
        onRefresh("This application changed since it was loaded. The queue has been refreshed.");
        return;
      }
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          onRefresh("Your admin access may have changed. Refreshing the queue.");
          return;
        }
        throw new Error("Could not save the review. Please try again.");
      }
      onRefresh(decision === "suspend" ? "Worker suspended." : decision === "approve" ? "Application approved." : "Application rejected.");
    } catch (requestError) {
      setError(requestError.message || "Could not save the review. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function openDocument() {
    if (opening) return;
    setError("");
    const popup = window.open("", "_blank");
    if (!popup) {
      setError("The document window was blocked. Allow pop-ups and try again.");
      return;
    }
    popup.opener = null;
    setOpening(true);
    try {
      const response = await fetch(`/api/admin/workers/${encodeURIComponent(application.userId)}/document`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not open the document. Please try again.");
      const result = await response.json();
      const url = new URL(result.url);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Could not open the document. Please try again.");
      popup.location.replace(url.href);
    } catch {
      popup.close();
      setError("Could not open the document. Please try again.");
    } finally {
      setOpening(false);
    }
  }

  return (
    <li className="min-w-0 rounded-2xl border border-white/10 bg-[rgba(23,23,23,.72)] p-4 shadow-[0_12px_30px_rgba(0,0,0,.14)] backdrop-blur-xl sm:p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mb-0 break-words text-lg font-bold tracking-[-.03em]">{application.fullName || "—"}</h2>
        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.12em] ${badgeClass[application.status] || ""}`}>{application.status}</span>
      </div>
      <dl className="m-0 grid gap-x-6 gap-y-2 break-words text-xs text-[#c3cbc6] sm:grid-cols-2">
        <div><dt className="inline text-[#c3cbc6]/65">Phone: </dt><dd className="inline">{application.phone || "—"}</dd></div>
        <div><dt className="inline text-[#c3cbc6]/65">Date of birth: </dt><dd className="inline">{application.dateOfBirth ? `${application.dateOfBirth} (age ${application.age})` : "Not provided"}</dd></div>
        <div><dt className="inline text-[#c3cbc6]/65">Submitted: </dt><dd className="inline">{displayDate(application.submittedAt)}</dd></div>
        <div><dt className="inline text-[#c3cbc6]/65">Reviewed: </dt><dd className="inline">{displayDate(application.reviewedAt)}</dd></div>
        <div><dt className="inline text-[#c3cbc6]/65">Document: </dt><dd className="inline">{application.hasDocument ? "Available" : "Not provided"}</dd></div>
      </dl>
      {application.hasDocument && <div className="mt-3"><button type="button" disabled={opening} onClick={openDocument} className={`${buttonClass} border border-white/20 text-[#F5F5F2] hover:bg-white/[.07]`}>{opening ? "Opening…" : "Open document ↗"}</button><p className="mb-0 mt-1 text-[11px] text-[#c3cbc6]/70">Private document · opens in a new window</p></div>}
      {application.status === "rejected" && application.rejectionReason && <p className="mb-0 mt-3 break-words rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]">Reason given: {application.rejectionReason}</p>}
      {application.status === "approved" && <div className="mt-4">
        {!confirmSuspend ? (
          <button type="button" disabled={busy} onClick={() => setConfirmSuspend(true)} className={`${buttonClass} border border-[#ffb2a8]/50 text-[#ffb2a8] hover:bg-[#ffb2a8]/10`}>Suspend worker</button>
        ) : (
          <div role="alertdialog" aria-labelledby={`${reasonId}-suspend-title`} aria-describedby={`${reasonId}-suspend-warning`} className="rounded-xl border border-[#ffb2a8]/40 bg-[#ffb2a8]/10 p-4">
            <p id={`${reasonId}-suspend-title`} className="mb-1 text-sm font-bold text-[#ffc4bc]">Suspend this worker?</p>
            <p id={`${reasonId}-suspend-warning`} className="mb-3 text-xs text-[#c3cbc6]">They will lose worker access. This action cannot currently be reversed in the admin panel.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => review("suspend")} className={`${buttonClass} bg-[#A31C1B] text-white hover:bg-[#bf2925]`}>{busy ? "Suspending…" : "Confirm suspension"}</button>
              <button type="button" disabled={busy} onClick={() => setConfirmSuspend(false)} className={`${buttonClass} border border-white/15 text-[#c3cbc6] hover:bg-white/[.06]`}>Cancel</button>
            </div>
          </div>
        )}
      </div>}
      {application.status === "pending" && <div className="mt-4">
        {!canApprove && <p className="mb-2 text-xs text-[#ffc4bc]">{application.dateOfBirth ? `This applicant must be between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE} to be approved. Reject with a reason.` : "No date of birth on file. Ask the worker to complete the one-time date-of-birth prompt before approval."}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy || !canApprove} onClick={() => review("approve")} className={`${buttonClass} bg-[#a7d8b3] text-[#06110C] hover:bg-[#c0e6c8] disabled:opacity-50`}>{busy ? "Saving…" : "Approve"}</button>
          <button type="button" disabled={busy} aria-expanded={rejecting} aria-controls={reasonId} onClick={() => setRejecting((open) => !open)} className={`${buttonClass} border border-[#f0a19c]/50 text-[#f0a19c] hover:bg-[#A31C1B]/20`}>Reject</button>
        </div>
        {rejecting && <form id={reasonId} className="mt-3" onSubmit={(event) => { event.preventDefault(); review("reject"); }}>
          <label htmlFor={`${reasonId}-reason`} className="block text-xs font-semibold text-[#F5F5F2]">Reason shown to the applicant (at least 5 characters)</label>
          <textarea id={`${reasonId}-reason`} value={reason} onChange={(event) => setReason(event.target.value)} required minLength={5} maxLength={500} rows={3} className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06110C]/80 p-3 text-sm text-[#F5F5F2] outline-none focus-visible:border-[#f0a19c] focus-visible:ring-2 focus-visible:ring-[#A31C1B]/50" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="submit" disabled={busy || reason.trim().length < 5} className={`${buttonClass} bg-[#A31C1B] text-white hover:bg-[#bf2925]`}>Confirm rejection</button>
            <button type="button" disabled={busy} onClick={() => setRejecting(false)} className={`${buttonClass} border border-white/15 text-[#c3cbc6] hover:bg-white/[.06]`}>Cancel</button>
          </div>
        </form>}
      </div>}
      <p role="alert" className={error ? "mb-0 mt-3 rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]" : "sr-only"}>{error}</p>
    </li>
  );
}
