"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useVisibleTabRefresh } from "@/app/components/useVisibleTabRefresh";
import { HELP_REQUEST_ROLES } from "@/app/lib/shops/dashboard-constants";
import { nextIndiaDate, relativeShiftLabel, requestTab } from "./request-lifecycle.mjs";
import OwnerWorkerReview from "./OwnerWorkerReview";
const inputClass = "min-h-11 w-full rounded-xl border border-[var(--owner-border)] bg-[rgba(6,7,10,.28)] px-3 text-sm text-[var(--g)] outline-none placeholder:text-[var(--owner-muted)]/55 focus-visible:ring-2 focus-visible:ring-[var(--r)]";
const tabs = [
  { id: "open", label: "Open" },
  { id: "filled", label: "Filled" },
  { id: "closed-expired", label: "Closed and expired" },
];

export default function OwnerHelpRequests({ initialRequests, shopStatus }) {
  const [requests, setRequests] = useState(initialRequests);
  const [activeTab, setActiveTab] = useState("open");
  const [draft, setDraft] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const formRef = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [expandedId, setExpandedId] = useState("");
  const [applications, setApplications] = useState({});
  const [profilePhotos, setProfilePhotos] = useState({});
  const [photoBusy, setPhotoBusy] = useState("");
  const [reviewBusy, setReviewBusy] = useState("");
  const [mounted, setMounted] = useState(false);
  const canPost = shopStatus === "verified";

  async function refreshRequests() {
    try {
      const response = await fetch("/api/owner/help-requests", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not refresh your requests.");
      setRequests(result.requests);
      setError("");
      return true;
    } catch (cause) {
      setError(cause.message || "Could not refresh your requests.");
      return false;
    }
  }

  async function refreshApplicants(requestId, { reportError = true } = {}) {
    try {
      const response = await fetch(`/api/owner/help-requests/${requestId}/applications`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not refresh applicants.");
      setApplications((current) => ({ ...current, [requestId]: result.applications }));
      setRequests((current) => current.map((row) => row.id === requestId
        ? { ...row, acceptedCount: result.request.acceptedCount, applicantsCount: result.request.applicantsCount, status: result.request.status }
        : row));
      if (reportError) setError("");
      return true;
    } catch (cause) {
      if (reportError) setError(cause.message || "Could not refresh applicants.");
      return false;
    }
  }

  async function refreshOwnerPanels() {
    const refreshed = await refreshRequests();
    if (refreshed && expandedId) await refreshApplicants(expandedId, { reportError: false });
  }

  useVisibleTabRefresh(refreshOwnerPanels);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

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
      setActiveTab("open");
      setMessage(result.request.notifiedCount > 0 ? `Help request posted. ${result.request.notifiedCount} worker${result.request.notifiedCount === 1 ? "" : "s"} notified.` : "Help request posted. No workers in this category yet.");
      formElement.reset();
      setDraft(null);
      setFormKey((current) => current + 1);
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }

  function postAgain(request) {
    setDraft({
      role: request.role,
      workersNeeded: request.workersNeeded,
      shiftDate: nextIndiaDate(),
      startTime: String(request.startTime).slice(0, 5),
      endTime: String(request.endTime).slice(0, 5),
      payInr: request.payInr,
      note: request.note || "",
    });
    setError("");
    setMessage("Request details copied. The shift date is set to tomorrow; review it before posting.");
    setFormKey((current) => current + 1);
    setActiveTab("open");
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      formRef.current?.querySelector("select")?.focus({ preventScroll: true });
    });
  }

  const visibleRequests = requests.filter((request) => requestTab(request) === activeTab);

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
    await refreshApplicants(request.id);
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
      await Promise.all([refreshRequests(), refreshApplicants(request.id, { reportError: false })]);
    } catch (cause) { setError(cause.message); }
    finally { setReviewBusy(""); }
  }

  async function loadWorkerPhoto(workerId) {
    setError("");
    setPhotoBusy(workerId);
    try {
      const response = await fetch(`/api/owner/workers/${workerId}/profile-photo`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load this worker's photo.");
      setProfilePhotos((current) => ({ ...current, [workerId]: result.signedUrl || null }));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setPhotoBusy("");
    }
  }

  return <div>
    <h2 className="mb-1 text-2xl font-bold tracking-tight text-[var(--g)]">Ask for help</h2>
    <p className="mb-5 max-w-2xl text-sm text-[var(--g)]/75">Approved workers matching this market and work type will see the request in their inbox. Review applications here and accept up to the number of workers requested.</p>
    <p className="-mt-3 mb-5 text-xs text-[var(--g)]/70">Request dates and times are shown in India Standard Time (IST).</p>
    <p className="-mt-3 mb-5 text-xs text-[var(--g)]/70">Request dates and times are shown in India Standard Time (IST).</p>
    <p className="-mt-3 mb-5 text-xs text-[var(--g)]/70">Request dates and times are shown in India Standard Time (IST).</p>
    {!canPost?<p className="mb-5 rounded-xl bg-[var(--c)]/60 p-3 text-sm text-[var(--g)]">Your shop needs admin approval before you can post a staffing request.</p>:null}
    <form ref={formRef} key={formKey} onSubmit={submit} className="grid gap-3 rounded-2xl border border-[var(--g)]/15 bg-[color-mix(in_srgb,var(--c)_32%,transparent)] p-4 sm:grid-cols-2" aria-label="Post a staffing request">
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Role<select name="role" defaultValue={draft?.role || HELP_REQUEST_ROLES[0]} className={inputClass}>{HELP_REQUEST_ROLES.map((role)=><option key={role}>{role}</option>)}</select></label>
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Workers needed<input name="workersNeeded" type="number" min="1" max="10" defaultValue={draft?.workersNeeded || 1} required className={inputClass}/></label>
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Shift date<input name="shiftDate" type="date" min={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())} defaultValue={draft?.shiftDate || ""} required className={inputClass}/></label>
      <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Starts<input name="startTime" type="time" defaultValue={draft?.startTime || ""} required className={inputClass}/></label><label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Ends<input name="endTime" type="time" defaultValue={draft?.endTime || ""} required className={inputClass}/></label></div>
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Pay per worker (₹)<input name="payInr" type="number" min="0" step="1" defaultValue={draft?.payInr ?? ""} required className={inputClass}/></label>
      <label className="grid gap-1 text-xs font-semibold text-[var(--g)] sm:col-span-2">Note (optional)<textarea name="note" maxLength="200" rows="3" defaultValue={draft?.note || ""} placeholder="Add details about the shift" className={inputClass}/></label>
      <button type="submit" disabled={!canPost||busy} className="min-h-11 rounded-full bg-[var(--r)] px-5 text-sm font-bold text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">{busy?"Posting…":"Post request"}</button>
    </form>
    {error?<p role="alert" className="mt-3 rounded-xl border border-rose-300/30 bg-rose-950/55 p-3 text-sm text-rose-100">{error}</p>:null}{message?<p role="status" className="mt-3 text-sm text-[var(--g)]">{message}</p>:null}
    <h3 className="mb-3 mt-8 text-lg font-bold text-[var(--g)]">Your requests</h3>
    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter help requests">
      {tabs.map((tab) => {
        const count = requests.filter((request) => requestTab(request) === tab.id).length;
        return <button key={tab.id} type="button" aria-pressed={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} className={`min-h-10 rounded-full border px-4 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--g)] ${activeTab === tab.id ? "border-[var(--g)] bg-[var(--g)] text-[var(--c)]" : "border-[var(--g)]/20 text-[var(--g)] hover:bg-[var(--c)]/60"}`}>{tab.label} ({count})</button>;
      })}
    </div>
    {!requests.length ? <p className="rounded-xl bg-[var(--c)]/45 p-4 text-sm text-[var(--g)]/75">No requests posted yet.</p> : visibleRequests.length === 0 ? <p className="rounded-xl bg-[var(--c)]/45 p-4 text-sm text-[var(--g)]/75">No {tabs.find((tab) => tab.id === activeTab)?.label.toLowerCase()} requests.</p> : <ul className="m-0 grid list-none gap-3 p-0">{visibleRequests.map((request)=><li key={request.id} className={`rounded-2xl border p-4 ${request.status === "expired" ? "border-slate-400/35 bg-slate-900/55" : "border-[var(--g)]/15 bg-[color-mix(in_srgb,var(--c)_38%,transparent)]"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="mb-1 font-bold text-[var(--g)]">{request.role}</h4><p className="mb-1 text-sm text-[var(--g)]/80">{request.workersNeeded} worker{request.workersNeeded===1?"":"s"} · {String(request.shiftDate).slice(0,10)} · {String(request.startTime).slice(0,5)}–{String(request.endTime).slice(0,5)} · ₹{request.payInr}</p>{mounted && <p className="mb-1 text-xs font-medium text-[var(--g)]/80">{relativeShiftLabel(request)}</p>}<p className="mb-0 text-xs text-[var(--g)]/70">{request.notifiedCount} notified · {request.applicantsCount} awaiting review · {request.acceptedCount}/{request.workersNeeded} accepted</p>{request.note?<p className="mb-0 mt-2 text-sm text-[var(--g)]/80">{request.note}</p>:null}</div><span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${request.status === "expired" ? "bg-slate-700 text-slate-100" : "bg-[var(--c)] text-[var(--g)]"}`}>{request.status}</span></div>{["open", "filled", "closed", "expired"].includes(request.status)?<div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>toggleApplicants(request)} className="min-h-11 rounded-full bg-[var(--c)] px-4 text-xs font-semibold text-[var(--g)]">{expandedId===request.id?"Hide applicants":"Review applicants"}</button>{request.status==="open"?<button type="button" onClick={()=>update(request.id,"closed")} className="min-h-11 rounded-full border border-[var(--g)] px-4 text-xs font-semibold text-[var(--g)]">Close request</button>:null}</div>:null}{request.status==="expired"?<button type="button" onClick={()=>postAgain(request)} className="mt-3 min-h-11 rounded-full bg-[var(--g)] px-4 text-xs font-semibold text-[var(--c)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--g)]">Post again</button>:null}{expandedId===request.id?<div className="mt-4 rounded-xl border border-[var(--g)]/15 bg-[var(--c)]/25 p-3">{applications[request.id]?applications[request.id].length?applications[request.id].map((application)=><div key={application.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--g)]/10 py-3 last:border-0"><div><p className="mb-1 text-sm font-semibold text-[var(--g)]">{application.fullName||"Worker"}</p><p className="mb-0 text-xs capitalize text-[var(--g)]/70">{application.status}</p><button type="button" onClick={()=>loadWorkerPhoto(application.workerId)} disabled={photoBusy===application.workerId} className="mt-2 min-h-10 rounded-full border border-[var(--g)]/30 px-3 text-xs font-semibold text-[var(--g)] underline disabled:opacity-50">{photoBusy===application.workerId?"Loading photo…":profilePhotos[application.workerId]===undefined?"View profile photo":"Refresh photo"}</button>{profilePhotos[application.workerId]?<Image src={profilePhotos[application.workerId]} alt={`${application.fullName||"Worker"} profile photo`} width={80} height={80} unoptimized className="mt-2 h-20 w-20 rounded-full object-cover"/>:profilePhotos[application.workerId]===null?<p className="mb-0 mt-1 text-xs text-[var(--g)]/70">No profile photo uploaded.</p>:null}{application.status==="accepted"&&application.phone?<a href={`tel:${application.phone}`} className="mt-1 inline-block text-xs font-semibold text-[var(--g)] underline">Call {application.phone}</a>:null}{application.status==="withdrawn"?<p className="mb-0 mt-1 text-xs text-[var(--g)]/70">Worker withdrew this application.</p>:null}</div>{application.status==="accepted"?<OwnerWorkerReview key={`${application.id}-${application.review?.updatedAt || application.completionAt || "pending"}`} requestId={request.id} application={application} onRefresh={()=>refreshApplicants(request.id,{reportError:false})}/>:null}{request.status === "open" && application.status==="applied"?<div className="flex gap-2"><button disabled={reviewBusy===application.id||request.acceptedCount>=request.workersNeeded} onClick={()=>decide(request,application.id,"accepted")} className="min-h-10 rounded-full bg-[var(--g)] px-4 text-xs font-semibold text-[var(--c)] disabled:opacity-50"><span>Accept</span></button><button disabled={reviewBusy===application.id} onClick={()=>decide(request,application.id,"declined")} className="min-h-10 rounded-full border border-[var(--g)] px-4 text-xs font-semibold text-[var(--g)] disabled:opacity-50"><span>Decline</span></button></div>:null}</div>):<p className="mb-0 py-2 text-sm text-[var(--g)]/70">No applications yet.</p>:<p className="mb-0 py-2 text-sm text-[var(--g)]/70">Loading applicants…</p>}</div>:null}</li>)}</ul>}
  </div>;
}
