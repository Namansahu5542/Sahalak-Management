"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const buttonClass = "inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs font-bold transition disabled:cursor-wait disabled:opacity-60";

export default function ShopReviewActions({ shopId, status, updatedAt, canApprove }) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(decision) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/shops/${shopId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reason, expectedStatus: status, expectedUpdatedAt: updatedAt }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not save the review.");
      setRejecting(false);
      setReason("");
      router.refresh(); // the shop moves to its new tab
    } catch (requestError) {
      setError(requestError.message);
      if (/reload/i.test(requestError.message)) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        {status !== "verified" ? (
          <button type="button" disabled={busy || !canApprove} onClick={() => send("approve")} className={`${buttonClass} bg-[#B99D73] text-[#090907] hover:bg-[#cfb894] disabled:bg-[#B99D73]/40`}>
            {busy ? "Saving…" : "Approve"}
          </button>
        ) : null}
        {status !== "rejected" ? (
          <button type="button" disabled={busy} onClick={() => setRejecting((open) => !open)} className={`${buttonClass} border border-[#ffb2a8]/50 text-[#ffb2a8] hover:bg-[#ffb2a8]/10`} aria-expanded={rejecting}>
            {status === "verified" ? "Revoke approval" : "Reject"}
          </button>
        ) : null}
        {status !== "verified" && !canApprove ? <span className="text-[11px] text-[#F5F3EF]/50">Needs a market, a location and both photos before it can be approved.</span> : null}
      </div>

      {rejecting ? (
        <div className="mt-3">
          <label htmlFor={`reason-${shopId}`} className="block text-xs font-semibold text-[#F5F3EF]/85">Reason shown to the owner</label>
          <textarea id={`reason-${shopId}`} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} rows={3}
            className="mt-1.5 w-full rounded-xl border border-[#6C5636] bg-[#090907]/90 p-3 text-sm text-[#F5F3EF] outline-none focus:border-[#B99D73]" placeholder="e.g. The photo does not show your shop. Please upload a clear picture." />
          <div className="mt-2 flex gap-2">
            <button type="button" disabled={busy || reason.trim().length < 5} onClick={() => send("reject")} className={`${buttonClass} bg-[#ffb2a8] text-[#090907] hover:bg-[#ffc4bc] disabled:bg-[#ffb2a8]/40`}>Confirm</button>
            <button type="button" disabled={busy} onClick={() => setRejecting(false)} className={`${buttonClass} border border-[#6C5636] text-[#F5F3EF]/70`}>Cancel</button>
          </div>
        </div>
      ) : null}

      <p role="alert" aria-live="polite" className={error ? "mb-0 mt-3 rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]" : "sr-only"}>{error}</p>
    </div>
  );
}