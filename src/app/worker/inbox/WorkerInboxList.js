"use client";

import Link from "next/link";
import { useState } from "react";
import { useVisibleTabRefresh } from "@/app/components/useVisibleTabRefresh";
import { matchesWorkerInboxFilter } from "./worker-inbox-filter.mjs";

export default function WorkerInboxList({ initialRequests }) {
  const [requests, setRequests] = useState(initialRequests);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  async function refreshInbox() {
    try {
      const response = await fetch("/api/worker/inbox", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not refresh matching requests.");
      setRequests(result.requests);
      setError("");
    } catch (cause) {
      setError(cause.message || "Could not refresh matching requests.");
    }
  }

  useVisibleTabRefresh(refreshInbox);

  const visibleRequests = requests.filter((request) => {
    const query = search.trim().toLocaleLowerCase();
    const matchesSearch = !query || [request.role, request.shopName, request.marketName, request.city, request.note]
      .filter(Boolean).some((value) => value.toLocaleLowerCase().includes(query));
    const matchesFilter = matchesWorkerInboxFilter(request.applicationStatus, filter);
    return matchesSearch && matchesFilter;
  });

  function resetFilters() {
    setSearch("");
    setFilter("all");
  }

  async function act(requestId, action) {
    if (busyId === requestId) return;
    setError(""); setMessage(""); setBusyId(requestId);
    try {
      const response = await fetch(`/api/worker/requests/${requestId}/application`, { method: action === "apply" ? "POST" : "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update your application.");
      setRequests((current) => current.map((request) => request.requestId === requestId ? { ...request, applicationStatus: result.application.status } : request));
      setMessage(action === "apply" ? "Application sent to the shop." : "Application withdrawn.");
      await refreshInbox();
    } catch (cause) {
      setError(cause.message);
    }
    finally { setBusyId(""); }
  }

  return <>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p className="mb-0 max-w-xl text-sm leading-relaxed text-[#C3CBC6]">Open staffing requests that match your selected markets and work types.</p>
      <Link href="/worker/applications" className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-[#F5F5F2] no-underline transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]">My applications</Link>
    </div>
    {error && <p role="alert" className="mb-3 rounded-xl border border-[#ffb6ae]/30 bg-[#A31C1B]/10 p-3 text-sm text-[#ffd2cc]">{error}</p>}
    {message && <p role="status" className="mb-3 rounded-xl border border-[#76B889]/25 bg-[#76B889]/10 p-3 text-sm text-[#B9E4C5]">{message}</p>}
    {requests.length > 0 && <div className="mb-5 grid gap-3 rounded-2xl border border-white/10 bg-[#101915]/90 p-3 sm:p-4">
      <label htmlFor="worker-request-search" className="sr-only">Search requests by role, shop, or market</label>
      <input id="worker-request-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search role, shop, or market" className="min-h-11 w-full rounded-xl border border-white/15 bg-[#06110C] px-3 text-sm text-[#F5F5F2] placeholder:text-[#9EAAA3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] sm:max-w-md" />
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter requests">
        {[["all", "All requests"], ["available", "Not applied"], ["applied", "Applied"]].map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`inline-flex min-h-10 items-center rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none ${filter === key ? "border-[#A31C1B] bg-[#A31C1B] text-white" : "border-white/15 bg-[#171717] text-[#C3CBC6] hover:border-white/25 hover:text-white"}`}>{label}</button>)}
        {(search || filter !== "all") && <button type="button" onClick={resetFilters} className="ml-auto inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-[#F0A19C] hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Reset filters</button>}
        <span aria-live="polite" className="ml-auto text-[11px] text-[#9EAAA3]">{visibleRequests.length} of {requests.length} requests</span>
      </div>
    </div>}
    {requests.length === 0 ? <p className="rounded-2xl border border-white/10 bg-[#101915] p-6 text-sm text-[#C3CBC6]">No matching requests yet.</p> : visibleRequests.length === 0 ? <div className="rounded-2xl border border-white/10 bg-[#101915] p-6"><p className="mb-3 text-sm text-[#C3CBC6]">No requests match these filters.</p><button type="button" onClick={resetFilters} className="inline-flex min-h-10 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-[#F5F5F2] hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Reset filters
    </button></div> : (
      <ul className="m-0 grid list-none gap-4 p-0">{visibleRequests.map((request) => (
        <li key={request.requestId} className="rounded-2xl border border-white/10 bg-[linear-gradient(145deg,rgba(23,23,23,.95),rgba(11,33,26,.92))] p-5">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <div><p className="mb-1 text-xs text-[#C3CBC6]">{request.marketName} · {request.city}</p><h2 className="mb-0 text-lg font-bold">{request.role}</h2></div>
            <span className="rounded-full border border-[#76B889]/30 bg-[#76B889]/10 px-3 py-1 text-xs font-semibold capitalize text-[#B9E4C5]">{request.requestStatus || "Open"}</span>
          </div>
          <p className="mb-1 text-sm text-[#F5F5F2]/85">{request.shopName}</p>
          <p className="mb-1 text-sm text-[#C3CBC6]">{request.workersNeeded} worker{request.workersNeeded === 1 ? "" : "s"} · {String(request.shiftDate).slice(0, 10)} · {String(request.startTime).slice(0, 5)}–{String(request.endTime).slice(0, 5)} · ₹{request.payInr} per worker</p>
          {request.note && <p className="mb-3 mt-3 rounded-xl border border-white/10 bg-[#06110C]/70 p-3 text-sm text-[#C3CBC6]">{request.note}</p>}
          {request.applicationStatus && request.applicationStatus !== "withdrawn" ? <div className="flex flex-wrap items-center gap-3"><span className="text-sm font-semibold capitalize text-[#B9E4C5]">{request.applicationStatus}</span>{((request.applicationStatus === "applied" && request.requestStatus === "open") || (request.applicationStatus === "accepted" && ["open", "filled"].includes(request.requestStatus))) && <button disabled={busyId === request.requestId} onClick={() => act(request.requestId, "withdraw")} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm font-semibold text-[#F5F5F2] transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] disabled:opacity-50">{busyId === request.requestId ? "Saving…" : request.applicationStatus === "accepted" ? "Withdraw from shift" : "Withdraw"}</button>}</div> : <button disabled={busyId === request.requestId || request.requestStatus !== "open"} onClick={() => act(request.requestId, "apply")} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] disabled:cursor-wait disabled:opacity-50">{busyId === request.requestId ? "Sending…" : request.applicationStatus === "withdrawn" ? "Apply again" : "I can do this"}</button>}
        </li>
      ))}</ul>
    )}
  </>;
}
