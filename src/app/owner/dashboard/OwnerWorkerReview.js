"use client";

import { useState } from "react";

export default function OwnerWorkerReview({ requestId, application, onRefresh }) {
  const [completedAt, setCompletedAt] = useState(application.completionAt || null);
  const [rating, setRating] = useState(application.review?.rating ? String(application.review.rating) : "5");
  const [feedback, setFeedback] = useState(application.review?.feedback || "");
  const [review, setReview] = useState(application.review || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function confirmCompletion() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/owner/help-requests/${requestId}/applications/${application.id}/completion`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not confirm completion.");
      setCompletedAt(result.completion.completedAt);
      await onRefresh();
      setMessage("Shift marked completed. You can now write the review.");
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }

  async function saveReview(event) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/owner/help-requests/${requestId}/applications/${application.id}/review`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: Number(rating), feedback }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this review.");
      setReview(result.review);
      await onRefresh();
      setMessage("Review saved. You can edit it later.");
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }

  return <div className="mt-3 w-full rounded-xl border border-[var(--g)]/15 bg-[var(--c)]/35 p-3">
    <h5 className="mb-2 text-xs font-bold text-[var(--g)]">Worker reviews</h5>
    {application.reviews?.length ? <ul className="mb-3 grid list-none gap-2 p-0">{application.reviews.map((item) => <li key={item.id} className="rounded-lg bg-[var(--c)]/45 p-2 text-xs text-[var(--g)]/80"><p className="mb-1 font-semibold">{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)} · {item.shopName} · {String(item.shiftDate).slice(0, 10)}</p>{item.feedback ? <p className="mb-0">{item.feedback}</p> : <p className="mb-0 italic">No written feedback.</p>}</li>)}</ul> : <p className="mb-2 text-xs text-[var(--g)]/65">No completed-shift reviews yet.</p>}
    {application.status === "accepted" && application.requestEnded ? !completedAt ? <div><p className="mb-2 text-xs text-[var(--g)]/75">The scheduled shift has ended. Confirm the work was completed to enable a review.</p><button type="button" onClick={confirmCompletion} disabled={busy} className="min-h-10 rounded-full bg-[var(--g)] px-3 text-xs font-semibold text-[var(--c)] disabled:opacity-50">{busy ? "Saving…" : "Confirm work completed"}</button></div> : <form onSubmit={saveReview} className="grid gap-2 border-t border-[var(--g)]/10 pt-3"><p className="mb-0 text-xs text-[var(--g)]/75">Work completed · {review ? "You can edit your review." : "Write one review for this shift."}</p><label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Rating<select value={rating} onChange={(event) => setRating(event.target.value)} className="min-h-10 rounded-lg border border-[var(--g)]/25 bg-[var(--c)] px-2 text-sm"><option value="5">5 · Excellent</option><option value="4">4 · Very good</option><option value="3">3 · Good</option><option value="2">2 · Needs improvement</option><option value="1">1 · Poor</option></select></label><label className="grid gap-1 text-xs font-semibold text-[var(--g)]">Feedback (optional)<textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} maxLength={1000} rows={3} className="rounded-lg border border-[var(--g)]/25 bg-[var(--c)] p-2 text-sm" placeholder="Share a brief note about the completed shift"/></label><button type="submit" disabled={busy} className="min-h-10 justify-self-start rounded-full bg-[var(--g)] px-4 text-xs font-semibold text-[var(--c)] disabled:opacity-50">{busy ? "Saving…" : review ? "Save review edits" : "Submit review"}</button></form> : null}
    {error && <p role="alert" className="mb-0 mt-2 text-xs text-red-700">{error}</p>}{message && <p role="status" className="mb-0 mt-2 text-xs text-[var(--g)]">{message}</p>}
  </div>;
}
