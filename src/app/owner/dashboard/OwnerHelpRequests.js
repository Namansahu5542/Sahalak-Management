"use client";

import { useState } from "react";
import { HELP_REQUEST_ROLES } from "@/app/lib/shops/dashboard-constants";
const inputClass = "min-h-11 w-full rounded-xl border border-[var(--g)]/25 bg-[color-mix(in_srgb,var(--c)_55%,transparent)] px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--g)]/50 focus-visible:ring-2 focus-visible:ring-[var(--g)]";

export default function OwnerHelpRequests({ initialRequests, shopStatus }) {
  const [requests, setRequests] = useState(initialRequests);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [expandedId, setExpandedId] = useState("");
  const [applications, setApplications] = useState({});
  const [reviewBusy, setReviewBusy] = useState("");
  const canPost = shopStatus === "verified";

  async function submit(event) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    payload.workersNeeded = Number(payload.workersNeeded); payload.payInr = Number(payload.payInr);
    try {
      const response = await fetch("/api/owner/help-requests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not post this request.");
      setRequests((current)=>[result.request,...current]);
      setMessage(result.request.notifiedCount > 0 ? `Help request posted. ${result.request.notifiedCount} worker${result.request.notifiedCount === 1 ? "" : "s"} notified.` : "Help request posted. No workers in this category yet.");
      formElement.reset();
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }

  async function update(id, status) {
    setError("");
    const response = await fetch(`/api/owner/help-requests/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
    const result = await response.json();
    if (!response.ok) return setError(result.error || "Could not update the request.");
    setRequests((current)=>current.map((request)=>request.id===id?{...request,...result.request}:request));
  }

  async function toggleApplicants(request) {
    setError("");
    if (expandedId === request.id) { setExpandedId(""); return; }
    setExpandedId(request.id);
    if (applications[request.id]) return;
    const response = await fetch(`/api/owner/help-requests/${request.id}/applications`);
    const result = await response.json();
    if (!response.ok) { setError(result.error || "Could not load applicants."); return; }
    setApplications((current) => ({ ...current, [request.id]: result.applications }));
  }

  async function decide(request, applicationId, decision) {
    setError(""); setReviewBusy(applicationId);
    try {
      const response = await fetch(`/api/owner/help-requests/${request.id}/applications`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ applicationId, decision }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this decision.");
      setApplications((current) => ({ ...current, [request.id]: current[request.id].map((row) => row.id === applicationId ? { ...row, status: result.application.status } : row) }));
      if (decision === "accepted") {
        const accepted = (applications[request.id] || []).filter((row) => row.status === "accepted").length + 1;
        setRequests((current) => current.map((row) => row.id === request.id ? { ...row, acceptedCount: accepted, status: accepted >= row.workersNeeded ? "filled" : row.status } : row));
      }
    } catch (cause) { setError(cause.message); }
    finally { setReviewBusy(""); }
  }

  return <div>
    <h2 className="mb-1 text-2xl font-bold tracking-tight text-[var(--g)]">Ask for help</h2>
    <p className="mb-5 max-w-2xl text-sm text-[var(--g)]/75">Approved workers matching this market and work type will see the request in their inbox. Review applications here and accept up to the number of workers requested.</p>
    {!canPost?<p className="mb-5 rounded-xl bg-[var(--c)]/60 p-3 text-sm text-[var(--g)]">Your shop needs admin approval before you can post a staffing request.</p>:null}
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-[var(--g)]/15 bg-[color-mix(in_srgb,var(--c)_32%,transparent)] p-4 sm:grid-cols-2" aria-label="Post a staffing request">
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Role<select name="role" className={inputClass}>{HELP_REQUEST_ROLES.map((role)=><option key={role}>{role}</option>)}</select></label>
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Workers needed<input name="workersNeeded" type="number" min="1" max="10" defaultValue="1" required className={inputClass}/></label>
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Shift date<input name="shiftDate" type="date" min={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())} required className={inputClass}/></label>
      <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Starts<input name="startTime" type="time" required className={inputClass}/></label><label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Ends<input name="endTime" type="time" required className={inputClass}/></label></div>
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Pay per worker (₹)<input name="payInr" type="number" min="0" step="1" required className={inputClass}/></label>
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)] sm:col-span-2">Note (optional)<textarea name="note" maxLength="200" rows="3" placeholder="Add details about the shift" className={inputClass}/></label>
      <button type="submit" disabled={!canPost||busy} className="min-h-11 rounded-full bg-[var(--r)] px-5 text-sm font-bold text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">{busy?"Posting…":"Post request"}</button>
    </form>
    {error?<p role="alert" className="mt-3 text-sm text-[var(--ink)]">{error}</p>:null}{message?<p role="status" className="mt-3 text-sm text-[var(--g)]">{message}</p>:null}
    <h3 className="mb-3 mt-8 text-lg font-bold text-[var(--g)]">Your requests</h3>
    {!requests.length?<p className="rounded-xl bg-[var(--c)]/45 p-4 text-sm text-[var(--g)]/75">No requests posted yet.</p>:<ul className="m-0 grid list-none gap-3 p-0">{requests.map((request)=><li key={request.id} className="rounded-2xl border border-[var(--g)]/15 bg-[color-mix(in_srgb,var(--c)_38%,transparent)] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="mb-1 font-bold text-[var(--g)]">{request.role}</h4><p className="mb-1 text-sm text-[var(--g)]/80">{request.workersNeeded} worker{request.workersNeeded===1?"":"s"} · {String(request.shiftDate).slice(0,10)} · {String(request.startTime).slice(0,5)}–{String(request.endTime).slice(0,5)} · ₹{request.payInr}</p><p className="mb-0 text-xs text-[var(--g)]/70">{request.notifiedCount} notified · {request.applicantsCount} awaiting review · {request.acceptedCount}/{request.workersNeeded} accepted</p>{request.note?<p className="mb-0 mt-2 text-sm text-[var(--g)]/80">{request.note}</p>:null}</div><span className="rounded-full bg-[var(--c)] px-3 py-1 text-xs font-semibold capitalize text-[var(--g)]">{request.status}</span></div>{request.status==="open"?<div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>toggleApplicants(request)} className="min-h-11 rounded-full bg-[var(--c)] px-4 text-xs font-semibold text-[var(--g)]">{expandedId===request.id?"Hide applicants":"Review applicants"}</button><button type="button" onClick={()=>update(request.id,"closed")} className="min-h-11 rounded-full border border-[var(--g)] px-4 text-xs font-semibold text-[var(--g)]">Close request</button></div>:null}{expandedId===request.id?<div className="mt-4 rounded-xl border border-[var(--g)]/15 bg-[var(--c)]/25 p-3">{applications[request.id]?applications[request.id].length?applications[request.id].map((application)=><div key={application.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--g)]/10 py-3 last:border-0"><div><p className="mb-1 text-sm font-semibold text-[var(--g)]">{application.fullName||"Worker"}</p><p className="mb-0 text-xs capitalize text-[var(--g)]/70">{application.status}</p></div>{application.status==="applied"?<div className="flex gap-2"><button disabled={reviewBusy===application.id||request.acceptedCount>=request.workersNeeded} onClick={()=>decide(request,application.id,"accepted")} className="min-h-10 rounded-full bg-[var(--g)] px-4 text-xs font-semibold text-[var(--c)] disabled:opacity-50">Accept</button><button disabled={reviewBusy===application.id} onClick={()=>decide(request,application.id,"declined")} className="min-h-10 rounded-full border border-[var(--g)] px-4 text-xs font-semibold text-[var(--g)] disabled:opacity-50">Decline</button></div>:null}</div>):<p className="mb-0 py-2 text-sm text-[var(--g)]/70">No applications yet.</p>:<p className="mb-0 py-2 text-sm text-[var(--g)]/70">Loading applicants…</p>}</div>:null}</li>)}</ul>}
  </div>;
}
