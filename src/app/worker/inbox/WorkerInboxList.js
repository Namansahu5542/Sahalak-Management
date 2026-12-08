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
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="mb-0 max-w-xl text-[15px] leading-relaxed text-[#d2c6c6]">Open staffing requests that match your selected markets and work types.</p>
      <Link href="/worker/applications" className="inline-flex min-h-11 items-center rounded-full border border-[rgba(235,224,220,.25)] bg-white/[.04] px-4 text-sm font-semibold text-[#efedef] no-underline transition-colors hover:bg-white/[.08] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19]">My applications</Link>
    </div>
    {error && <p role="alert" className="mb-3 rounded-xl border border-rose-300/30 bg-rose-950/55 p-3 text-sm text-rose-100">{error}</p>}
    {message && <p role="status" className="mb-3 rounded-xl border border-[#d4ff19]/25 bg-[#d4ff19]/[.07] p-3 text-sm text-[#efffc0]">{message}</p>}
    {requests.length > 0 && <div className="mb-5 grid gap-3 rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.6),rgba(30,31,39,.82))] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,.04)] sm:p-4">
      <label htmlFor="worker-request-search" className="sr-only">Search requests by role, shop, or market</label>
      <input id="worker-request-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="⌕  Search role, shop, or market" className="min-h-[50px] w-full rounded-[13px] border border-white/15 bg-[rgba(6,7,10,.62)] px-4 text-sm text-[#efedef] placeholder:text-[#b3a8a7] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19] sm:max-w-md" />
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter requests">
        {[["all", "All requests"], ["available", "Not applied"], ["applied", "Applied"]].map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`inline-flex min-h-10 items-center rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none ${filter === key ? "border-[#6ca4ff] bg-[#24477f] text-white" : "border-white/15 bg-black/20 text-[#d2c6c6] hover:border-white/25 hover:text-white"}`}>{label}</button>)}
        {(search || filter !== "all") && <button type="button" onClick={resetFilters} className="ml-auto inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-[#d4ff19] hover:bg-white/[.06] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19]">Reset filters</button>}
        <span aria-live="polite" className="ml-auto text-[11px] text-[#d2c6c6]/75">{visibleRequests.length} of {requests.length} requests</span>
      </div>
    </div>}
    {requests.length === 0 ? <div className="rounded-[22px] border border-dashed border-[#72a9ff]/70 bg-[rgba(6,7,10,.45)] p-6"><p className="mb-1 text-sm font-bold text-[#efedef]">No matching requests yet</p><p className="mb-0 text-sm leading-relaxed text-[#d2c6c6]">New requests that fit your saved markets and work types will appear here.</p></div> : visibleRequests.length === 0 ? <div className="rounded-[22px] border border-dashed border-[#72a9ff]/70 bg-[rgba(6,7,10,.45)] p-6"><p className="mb-3 text-sm text-[#d2c6c6]">No requests match these filters.</p><button type="button" onClick={resetFilters} className="inline-flex min-h-10 items-center rounded-full border border-white/20 px-4 text-sm font-semibold text-[#efedef] hover:bg-white/[.06] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19]">Reset filters
    </button></div> : (
      <ul className="m-0 grid list-none gap-4 p-0">{visibleRequests.map((request) => (
        <li key={request.requestId} className="rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <div><p className="mb-1 text-xs text-[#d2c6c6]">{request.marketName} · {request.city}</p><h2 className="mb-0 text-[21px] font-bold leading-[1.3]">{request.role}</h2></div>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${request.requestStatus === "expired" ? "border-white/20 bg-white/[.07] text-[#d2c6c6]" : "border-[#6ca4ff] bg-[#24477f] text-white"}`}>{request.requestStatus || "Open"}</span>
          </div>
          <p className="mb-1 text-sm font-semibold text-[#efedef]/90">{request.shopName}</p>
          {request.ownerPhone ? <a href={`tel:${request.ownerPhone.replace(/[^+\d]/g, "")}`} aria-label={`Call ${request.shopName} owner at ${request.ownerPhone}`} className="mb-3 inline-flex min-h-10 w-fit items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[#d4ff19] underline decoration-[#d4ff19]/50 underline-offset-4 hover:text-[#e3ff62] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19]">Call shop owner: {request.ownerPhone}</a> : null}
          <p className="mb-1 text-sm leading-relaxed text-[#d2c6c6]">{request.workersNeeded} worker{request.workersNeeded === 1 ? "" : "s"} · {String(request.shiftDate).slice(0, 10)} · {String(request.startTime).slice(0, 5)}–{String(request.endTime).slice(0, 5)} · ₹{request.payInr} per worker</p>
          {request.note && <p className="my-3 rounded-xl border border-white/10 bg-[rgba(6,7,10,.42)] p-3 text-sm text-[#d2c6c6]">{request.note}</p>}
          {request.applicationStatus && request.applicationStatus !== "withdrawn" ? <div className="flex flex-wrap items-center gap-3"><span className="rounded-full border border-[#d4ff19]/30 bg-[#d4ff19]/[.07] px-3 py-1 text-sm font-semibold capitalize text-[#efffc0]">{request.applicationStatus}</span>{((request.applicationStatus === "applied" && request.requestStatus === "open") || (request.applicationStatus === "accepted" && ["open", "filled"].includes(request.requestStatus))) && <button disabled={busyId === request.requestId} onClick={() => act(request.requestId, "withdraw")} className="min-h-11 rounded-full border border-white/20 bg-black/15 px-4 text-sm font-semibold text-[#efedef] transition-colors hover:bg-white/[.08] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19] disabled:opacity-50">{busyId === request.requestId ? "Saving…" : request.applicationStatus === "accepted" ? "Withdraw from shift" : "Withdraw"}</button>}</div> : <button disabled={busyId === request.requestId || request.requestStatus !== "open"} onClick={() => act(request.requestId, "apply")} className="inline-flex min-h-[46px] items-center justify-center rounded-[13px] bg-[#d4ff19] px-5 text-sm font-bold text-[#11130a] transition-colors hover:bg-[#e3ff62] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19] disabled:cursor-wait disabled:opacity-50">{busyId === request.requestId ? "Sending…" : request.applicationStatus === "withdrawn" ? "Apply again" : "I can do this"}</button>}
        </li>
      ))}</ul>
    )}
  </>;
}
