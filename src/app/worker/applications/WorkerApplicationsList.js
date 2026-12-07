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
  return <>
    {error && <p role="alert" className="mb-4 rounded-xl border border-[#ffb6ae]/30 bg-[#A31C1B]/10 p-3 text-sm text-[#ffd2cc]">{error}</p>}
    {message && <p role="status" className="mb-4 rounded-xl border border-[#76B889]/25 bg-[#76B889]/10 p-3 text-sm text-[#B9E4C5]">{message}</p>}
    {!applications.length ? <p className="rounded-2xl border border-white/10 bg-[#101915] p-6 text-sm text-[#C3CBC6]">You have not applied to any requests yet.</p> : <ul className="m-0 grid list-none gap-3 p-0">{applications.map((application) => <li key={application.id} className="rounded-2xl border border-white/10 bg-[linear-gradient(145deg,rgba(23,23,23,.95),rgba(11,33,26,.92))] p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="mb-1 break-words text-lg font-bold">{application.role}</h2><p className="mb-1 text-sm text-[#C3CBC6]">{application.shopName} · {application.marketName}, {application.city}</p><p className="mb-0 text-sm text-[#AEB9B2]">{String(application.shiftDate).slice(0, 10)} · {String(application.startTime).slice(0, 5)}–{String(application.endTime).slice(0, 5)} · ₹{application.payInr}</p></div><span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${application.status === "accepted" ? "border-[#76B889]/30 bg-[#76B889]/10 text-[#B9E4C5]" : application.status === "declined" ? "border-[#ffb6ae]/25 bg-[#A31C1B]/10 text-[#ffd2cc]" : "border-white/15 bg-white/[.04] text-[#C3CBC6]"}`}>{application.status}</span></div>{application.reviewRating ? <div className="mt-4 rounded-xl border border-[#76B889]/25 bg-[#76B889]/[.06] p-3"><p className="mb-1 text-sm font-semibold text-[#B9E4C5]">Owner review · {"★".repeat(application.reviewRating)}{"☆".repeat(5 - application.reviewRating)}</p>{application.reviewFeedback ? <p className="mb-0 text-sm text-[#C3CBC6]">{application.reviewFeedback}</p> : <p className="mb-0 text-sm italic text-[#C3CBC6]">No written feedback.</p>}</div> : null}{((application.status === "applied" && application.requestStatus === "open") || (application.status === "accepted" && ["open", "filled"].includes(application.requestStatus))) ? <button disabled={busyId === application.id} onClick={() => withdraw(application)} className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-[#F5F5F2] transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-50">{busyId === application.id ? "Saving…" : application.status === "accepted" ? "Withdraw from accepted shift" : "Withdraw application"}</button> : null}</li>)}</ul>}
  </>;
}
