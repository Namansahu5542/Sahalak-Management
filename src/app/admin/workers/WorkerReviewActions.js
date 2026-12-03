"use client";

import Link from "next/link";
import { useId, useState } from "react";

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
  "inline-flex min-h-10 items-center justify-center rounded-xl px-4 text-xs font-bold transition disabled:cursor-wait disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B99D73]";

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

export default function WorkerReviewActions({ status, applications }) {
  const [notice, setNotice] = useState("");
  function refresh(message) {
    setNotice(message);
    window.location.reload();
  }

  return (
    <div>
      <h1 className="mb-1 text-3xl font-extrabold tracking-tighter">Review workers</h1>
      <p className="mb-6 text-sm text-[#F5F3EF]/55">
        Review worker applications and their documents. Applicants can see the reason if you reject.
      </p>
      <nav aria-label="Review status" className="mb-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.status}
            href={`/admin/workers?status=${tab.status}`}
            aria-current={tab.status === status ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-xs font-semibold no-underline transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B99D73] ${
              tab.status === status
                ? "border-[#B99D73] bg-[#B99D73]/20 text-[#B99D73]"
                : "border-[#6C5636] text-[#F5F3EF]/70 hover:border-[#B99D73]"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <p role="status" className="sr-only">{notice}</p>
      {applications.length === 0 ? (
        <p className="rounded-2xl border border-[#6C5636]/60 p-6 text-sm text-[#F5F3EF]/60">Nothing here right now.</p>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {applications.map((application) => (
            <WorkerCard key={`${application.userId}-${application.submittedAt}`} application={application} onRefresh={refresh} />
          ))}
        </ul>
      )}
    </div>
  );
}

function WorkerCard({ application, onRefresh }) {
  const reasonId = useId();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [documentBusy, setDocumentBusy] = useState(false);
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

  async function replaceDocument(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || documentBusy) return;
    setDocumentBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("document", file);
      const response = await fetch(`/api/admin/workers/${encodeURIComponent(application.userId)}/document`, {
        method: "PATCH", body: form, cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not replace the document. Check its type and size, then try again.");
      onRefresh("Worker document replaced.");
    } catch (requestError) {
      setError(requestError.message || "Could not replace the document.");
    } finally {
      setDocumentBusy(false);
    }
  }

  async function removeDocument() {
    if (documentBusy || !window.confirm("Remove this private document? An approved worker will be suspended.")) return;
    setDocumentBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/workers/${encodeURIComponent(application.userId)}/document`, {
        method: "DELETE", cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not remove the document. Please try again.");
      onRefresh("Worker document removed.");
    } catch (requestError) {
      setError(requestError.message || "Could not remove the document.");
    } finally {
      setDocumentBusy(false);
    }
  }

  return (
    <li className="min-w-0 rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mb-0 break-words text-lg font-bold tracking-[-.03em]">{application.fullName || "—"}</h2>
        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.12em] ${badgeClass[application.status] || ""}`}>{application.status}</span>
      </div>
      <dl className="m-0 grid gap-x-6 gap-y-1 break-words text-xs text-[#F5F3EF]/70 sm:grid-cols-2">
        <div><dt className="inline text-[#F5F3EF]/45">Phone: </dt><dd className="inline">{application.phone || "—"}</dd></div>
        <div><dt className="inline text-[#F5F3EF]/45">Submitted: </dt><dd className="inline">{displayDate(application.submittedAt)}</dd></div>
        <div><dt className="inline text-[#F5F3EF]/45">Reviewed: </dt><dd className="inline">{displayDate(application.reviewedAt)}</dd></div>
        <div><dt className="inline text-[#F5F3EF]/45">Document: </dt><dd className="inline">{application.hasDocument ? "Available" : "Not provided"}</dd></div>
      </dl>
      {application.hasDocument && <div className="mt-3"><button type="button" disabled={opening} onClick={openDocument} className={`${buttonClass} border border-[#B99D73]/60 text-[#B99D73] hover:bg-[#B99D73]/10`}>{opening ? "Opening…" : "Open document ↗"}</button><p className="mb-0 mt-1 text-[11px] text-[#F5F3EF]/50">Private document · opens in a new window</p></div>}
      {application.status !== "suspended" && <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className={`${buttonClass} cursor-pointer border border-[#B99D73]/60 text-[#B99D73] hover:bg-[#B99D73]/10`}>
          {documentBusy ? "Saving…" : application.hasDocument ? "Replace document" : "Add document"}
          <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={documentBusy} onChange={replaceDocument} className="sr-only" />
        </label>
        {application.hasDocument && <button type="button" disabled={documentBusy} onClick={removeDocument} className={`${buttonClass} border border-[#ffb2a8]/50 text-[#ffb2a8] hover:bg-[#ffb2a8]/10`}>Remove document</button>}
      </div>}
      {application.status === "rejected" && application.rejectionReason && <p className="mb-0 mt-3 break-words rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]">Reason given: {application.rejectionReason}</p>}
      {application.status === "approved" && <div className="mt-4">
        {!confirmSuspend ? (
          <button type="button" disabled={busy} onClick={() => setConfirmSuspend(true)} className={`${buttonClass} border border-[#ffb2a8]/50 text-[#ffb2a8] hover:bg-[#ffb2a8]/10`}>Suspend worker</button>
        ) : (
          <div role="alertdialog" aria-labelledby={`${reasonId}-suspend-title`} aria-describedby={`${reasonId}-suspend-warning`} className="rounded-xl border border-[#ffb2a8]/40 bg-[#ffb2a8]/10 p-4">
            <p id={`${reasonId}-suspend-title`} className="mb-1 text-sm font-bold text-[#ffc4bc]">Suspend this worker?</p>
            <p id={`${reasonId}-suspend-warning`} className="mb-3 text-xs text-[#F5F3EF]/70">They will lose worker access. This action cannot currently be reversed in the admin panel.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => review("suspend")} className={`${buttonClass} bg-[#ffb2a8] text-[#090907]`}>{busy ? "Suspending…" : "Confirm suspension"}</button>
              <button type="button" disabled={busy} onClick={() => setConfirmSuspend(false)} className={`${buttonClass} border border-[#6C5636] text-[#F5F3EF]/70`}>Cancel</button>
            </div>
          </div>
        )}
      </div>}
      {application.status === "pending" && <div className="mt-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => review("approve")} className={`${buttonClass} bg-[#B99D73] text-[#090907] hover:bg-[#cfb894]`}>{busy ? "Saving…" : "Approve"}</button>
          <button type="button" disabled={busy} aria-expanded={rejecting} aria-controls={reasonId} onClick={() => setRejecting((open) => !open)} className={`${buttonClass} border border-[#ffb2a8]/50 text-[#ffb2a8] hover:bg-[#ffb2a8]/10`}>Reject</button>
        </div>
        {rejecting && <form id={reasonId} className="mt-3" onSubmit={(event) => { event.preventDefault(); review("reject"); }}>
          <label htmlFor={`${reasonId}-reason`} className="block text-xs font-semibold text-[#F5F3EF]/85">Reason shown to the applicant (at least 5 characters)</label>
          <textarea id={`${reasonId}-reason`} value={reason} onChange={(event) => setReason(event.target.value)} required minLength={5} maxLength={500} rows={3} className="mt-1.5 w-full rounded-xl border border-[#6C5636] bg-[#090907]/90 p-3 text-sm text-[#F5F3EF] outline-none focus:border-[#B99D73]" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="submit" disabled={busy || reason.trim().length < 5} className={`${buttonClass} bg-[#ffb2a8] text-[#090907] hover:bg-[#ffc4bc]`}>Confirm rejection</button>
            <button type="button" disabled={busy} onClick={() => setRejecting(false)} className={`${buttonClass} border border-[#6C5636] text-[#F5F3EF]/70`}>Cancel</button>
          </div>
        </form>}
      </div>}
      <p role="alert" className={error ? "mb-0 mt-3 rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]" : "sr-only"}>{error}</p>
    </li>
  );
}
