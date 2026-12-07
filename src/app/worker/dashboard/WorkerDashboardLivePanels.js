"use client";

import Link from "next/link";
import { useState } from "react";
import { useVisibleTabRefresh } from "@/app/components/useVisibleTabRefresh";

export default function WorkerDashboardLivePanels({ initialData }) {
  const [data, setData] = useState(initialData);
  const [refreshError, setRefreshError] = useState("");

  async function refreshSummary() {
    try {
      const response = await fetch("/api/worker/dashboard/summary", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not refresh worker activity.");
      setData(result);
      setRefreshError("");
    } catch (error) {
      setRefreshError(error.message || "Could not refresh worker activity.");
    }
  }

  useVisibleTabRefresh(refreshSummary);

  return <>
    <section aria-label="Your activity summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {[
        [data.preferences.matchingRequestCount, "Matching requests", "Currently open and matched to your preferences"],
        [data.preferences.applicationCount, "Applications", "Your saved application history"],
        [data.preferences.markets.length, "Selected markets", "Markets in your worker preferences"],
      ].map(([value, label, detail]) => <article key={label} className="min-w-0 rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-4 sm:p-5"><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.12em] text-[#b3a8a7]">{label}</p><p className="mb-1 text-2xl font-bold tracking-tight text-[#efedef]">{value}</p><p className="mb-0 text-[11px] leading-relaxed text-[#b3a8a7]">{detail}</p></article>)}
    </section>
    {refreshError && <p role="status" className="-mt-4 text-xs text-[#d4ff19]">Could not refresh some worker activity. Showing the last saved data.</p>}

    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,.8fr)]">
      <section aria-labelledby="requests-title" className="min-w-0 rounded-2xl border border-white/15 bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#d2c6c6]">Your inbox</p><h2 id="requests-title" className="mb-0 text-xl font-bold">Matching requests</h2></div><Link href="/worker/inbox" className="inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-[#d4ff19] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">View all <span aria-hidden="true" className="ml-1">→</span></Link></div>
        {data.requests.length === 0 ? <div className="rounded-xl border border-white/10 bg-[#06070a]/65 p-5"><p className="mb-1 text-sm font-semibold text-[#efedef]">Nothing here just yet.</p><p className="mb-0 text-sm leading-relaxed text-[#d2c6c6]">New requests will appear when an approved shop needs help in one of your selected markets and work types.</p></div> : <ul className="m-0 grid list-none gap-3 p-0">{data.requests.map((request) => <li key={request.requestId} className="min-w-0 rounded-xl border border-white/10 bg-[#06070a]/65 p-4 transition-colors hover:border-white/20 motion-reduce:transition-none sm:p-5"><div className="mb-3 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="mb-1 font-mono text-[10px] text-[#b3a8a7]">{request.marketName} · {request.city}</p><h3 className="mb-0 break-words text-base font-bold">{request.role}</h3></div><p className="mb-0 shrink-0 rounded-lg border border-white/10 bg-white/[.04] px-2.5 py-1.5 text-xs font-bold text-[#efedef]">₹{request.payInr}<span className="ml-1 font-medium text-[#b3a8a7]">/ shift</span></p></div><p className="mb-3 break-words text-xs leading-relaxed text-[#d2c6c6]">{request.shopName} · {String(request.shiftDate).slice(0, 10)} · {String(request.startTime).slice(0, 5)}–{String(request.endTime).slice(0, 5)} · {request.workersNeeded} {request.workersNeeded === 1 ? "worker" : "workers"}</p><div className="flex flex-wrap items-center justify-between gap-2">{request.applicationStatus ? <span className="inline-flex rounded-full border border-[#d4ff19]/40 bg-[#d4ff19]/15 px-2.5 py-1 text-[10px] font-semibold capitalize text-[#d4ff19]">{request.applicationStatus}</span> : <span className="text-[10px] text-[#b3a8a7]">Matched to your preferences</span>}<Link href="/worker/inbox" className="inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-semibold text-[#d4ff19] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">Review request <span aria-hidden="true" className="ml-1">→</span></Link></div></li>)}</ul>}
      </section>
      <aside className="grid min-w-0 gap-5">
        <section aria-labelledby="preferences-title" className="rounded-2xl border border-white/15 bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.14em] text-[#d2c6c6]">Work profile</p><h2 id="preferences-title" className="mb-0 text-lg font-bold">Your preferences</h2></div><Link href="/worker/activate" className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-[#d4ff19] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">Edit</Link></div><p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#6ca4ff]/25 bg-[#6ca4ff]/10 px-3 py-1.5 text-[10px] font-semibold text-[#eaf1ff]"><span aria-hidden="true" className="size-1.5 rounded-full bg-[#6ca4ff]" />Approved worker</p><p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#d2c6c6]">Markets</p><p className="mb-4 text-sm leading-relaxed">{data.preferences.markets.length ? data.preferences.markets.join(", ") : "Choose your markets to get matched."}</p><p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#d2c6c6]">Work types</p><p className="mb-4 text-sm leading-relaxed">{data.preferences.workTypes.length ? data.preferences.workTypes.join(", ") : "Choose the work you’re interested in."}</p><p className="mb-0 rounded-xl border border-white/10 bg-[#06070a]/55 p-3 text-xs text-[#d2c6c6]">Matching alerts are {data.preferences.alertsPaused ? "paused" : "on"}.</p></section>
        <section aria-labelledby="applications-title" className="rounded-2xl border border-white/15 bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6"><div className="mb-3 flex items-center justify-between gap-2"><h2 id="applications-title" className="mb-0 text-lg font-bold">Your applications</h2><Link href="/worker/applications" className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-[#d4ff19] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">View all</Link></div>{data.applications.length === 0 ? <p className="mb-0 text-sm leading-relaxed text-[#d2c6c6]">Applications you send will appear here.</p> : <ul className="m-0 grid list-none gap-3 p-0">{data.applications.map((application) => <li key={application.id} className="border-t border-white/10 pt-3 first:border-0 first:pt-0"><p className="mb-1 break-words text-sm font-semibold">{application.role} · {application.shopName}</p><p className="mb-0 text-xs capitalize text-[#d2c6c6]">{application.status} · {String(application.shiftDate).slice(0, 10)}</p>{application.reviewRating ? <p className="mb-0 mt-1 text-xs text-[#eaf1ff]">Owner review: {"★".repeat(application.reviewRating)}{"☆".repeat(5 - application.reviewRating)}</p> : null}</li>)}</ul>}</section>
      </aside>
    </div>
  </>;
}
