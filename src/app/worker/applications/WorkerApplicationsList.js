"use client";

import { useState } from "react";

export default function WorkerApplicationsList({ initialApplications }) {
  const [applications, setApplications] = useState(initialApplications);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  async function withdraw(application) {
    setBusyId(application.id); setError("");
    try {
      const response = await fetch(`/api/worker/requests/${application.requestId}/application`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not withdraw this application.");
      setApplications((rows) => rows.map((row) => row.id === application.id ? { ...row, status: result.application.status } : row));
    } catch (cause) { setError(cause.message); }
    finally { setBusyId(""); }
  }
  return <>
    {error && <p role="alert" className="mb-4 rounded-xl border border-[#ffb6ae]/30 bg-[#A31C1B]/10 p-3 text-sm text-[#ffd2cc]">{error}</p>}
    {!applications.length ? <p className="rounded-2xl border border-white/10 bg-[#101915] p-6 text-sm text-[#C3CBC6]">You have not applied to any requests yet.</p> : <ul className="m-0 grid list-none gap-3 p-0">{applications.map((application) => <li key={application.id} className="rounded-2xl border border-white/10 bg-[linear-gradient(145deg,rgba(23,23,23,.95),rgba(11,33,26,.92))] p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="mb-1 break-words text-lg font-bold">{application.role}</h2><p className="mb-1 text-sm text-[#C3CBC6]">{application.shopName} · {application.marketName}, {application.city}</p><p className="mb-0 text-sm text-[#AEB9B2]">{String(application.shiftDate).slice(0, 10)} · {String(application.startTime).slice(0, 5)}–{String(application.endTime).slice(0, 5)} · ₹{application.payInr}</p></div><span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${application.status === "accepted" ? "border-[#76B889]/30 bg-[#76B889]/10 text-[#B9E4C5]" : application.status === "declined" ? "border-[#ffb6ae]/25 bg-[#A31C1B]/10 text-[#ffd2cc]" : "border-white/15 bg-white/[.04] text-[#C3CBC6]"}`}>{application.status}</span></div>{application.status === "applied" && application.requestStatus === "open" && <button disabled={busyId === application.id} onClick={() => withdraw(application)} className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-[#F5F5F2] transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-50">{busyId === application.id ? "Saving…" : "Withdraw application"}</button>}</li>)}</ul>}
  </>;
}
