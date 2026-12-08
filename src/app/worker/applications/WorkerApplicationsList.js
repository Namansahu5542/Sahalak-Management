"use client";

import { useState } from "react";
import { useVisibleTabRefresh } from "@/app/components/useVisibleTabRefresh";

export default function WorkerApplicationsList({ initialApplications }) {
  const [applications, setApplications] = useState(initialApplications);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function refreshApplications() {
    try {
      const response = await fetch("/api/worker/applications", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not refresh your applications.");
      setApplications(result.applications);
      setError("");
    } catch (cause) {
      setError(cause.message || "Could not refresh your applications.");
    }
  }

  useVisibleTabRefresh(refreshApplications);

  async function withdraw(application) {
    setBusyId(application.id); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/worker/requests/${application.requestId}/application`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not withdraw this application.");
      setApplications((rows) => rows.map((row) => row.id === application.id ? { ...row, status: result.application.status } : row));
      setMessage(result.application.ownerNotified
        ? "You withdrew from this request. The owner has been emailed."
        : "You withdrew from this request. The owner can see the updated status in their dashboard.");
      await refreshApplications();
    } catch (cause) { setError(cause.message); }
    finally { setBusyId(""); }
  }
  return (
    <>
      {error && <p role="alert" className="mb-4 rounded-xl border border-rose-300/30 bg-rose-950/55 p-4 text-sm text-rose-100">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-xl border border-[#8fd19e]/30 bg-[#8fd19e]/10 p-4 text-sm text-[#c8ead0]">{message}</p>}
      {!applications.length ? (
        <p className="mb-0 rounded-2xl border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-6 text-sm leading-relaxed text-[#d2c6c6]">You have not applied to any requests yet.</p>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {applications.map((application) => (
            <li key={application.id} className="application-card rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="mb-2 break-words text-xl font-bold leading-tight">{application.role}</h2>
                  <p className="mb-2 text-sm text-[#ded2d0]">{application.shopName} · {application.marketName}, {application.city}</p>
                  <p className="mb-0 text-sm text-[#c8c6c0]">{String(application.shiftDate).slice(0, 10)} · {String(application.startTime).slice(0, 5)}–{String(application.endTime).slice(0, 5)} · ₹{application.payInr}</p>
                </div>
                <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${application.status === "accepted" ? "border-[#8fd19e]/40 bg-[#8fd19e]/10 text-[#c8ead0]" : application.status === "declined" ? "border-[#ffb2a8]/40 bg-[#ffb2a8]/10 text-[#ffc4bc]" : "border-white/20 bg-white/[.05] text-[#dedcd7]"}`}>{application.status}</span>
              </div>
              {application.reviewRating ? (
                <div className="mt-5 rounded-xl border border-[#8fd19e]/25 bg-black/15 p-4">
                  <p className="mb-2 text-sm font-semibold text-[#c8ead0]">Owner review · {"★".repeat(application.reviewRating)}{"☆".repeat(5 - application.reviewRating)}</p>
                  {application.reviewFeedback ? <p className="mb-0 text-sm leading-relaxed text-[#dedcd7]">{application.reviewFeedback}</p> : <p className="mb-0 text-sm text-[#c8c6c0]">No written feedback.</p>}
                </div>
              ) : null}
              {((application.status === "applied" && application.requestStatus === "open") || (application.status === "accepted" && ["open", "filled"].includes(application.requestStatus))) ? (
                <button disabled={busyId === application.id} onClick={() => withdraw(application)} className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4 text-sm font-semibold text-[#efedef] transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-50">{busyId === application.id ? "Saving…" : application.status === "accepted" ? "Withdraw from accepted shift" : "Withdraw application"}</button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
