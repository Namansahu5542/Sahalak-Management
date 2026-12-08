"use client";

import Link from "next/link";
import { useState } from "react";

export default function CustomerShopReviews({ shopId, canReview, isSignedIn, callbackUrl, reviewCount, averageRating, hasReviewed: initialHasReviewed }) {
  const [expanded, setExpanded] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ count: reviewCount, averageRating });
  const [hasReviewed, setHasReviewed] = useState(initialHasReviewed);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const loginHref = `/choose-role/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  async function loadReviews({ nextOffset = 0, append = false } = {}) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/shops/${shopId}/reviews?offset=${nextOffset}`, { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not load reviews.");
      setReviews((current) => append ? [...current, ...result.reviews] : result.reviews);
      setSummary(result.summary);
      setHasReviewed(result.summary.viewerHasReviewed);
      setHasMore(result.hasMore);
      setOffset(nextOffset + result.reviews.length);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleReviews() {
    if (!expanded && reviews.length === 0 && !loading) loadReviews();
    setExpanded((current) => !current);
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/shops/${shopId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: Number(formData.get("rating")), reviewText: formData.get("reviewText") }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not submit your review.");
      form.reset();
      setSubmitted(true);
      setHasReviewed(true);
      setExpanded(true);
      const savedReview = { ...result.review, isMine: true };
      setReviews((current) => [savedReview, ...current.filter((review) => review.id !== savedReview.id)]);
      setSummary((current) => {
        const count = Number(current.count) || 0;
        const previousAverage = Number(current.averageRating) || 0;
        return { count: count + 1, averageRating: Number(((previousAverage * count + savedReview.rating) / (count + 1)).toFixed(1)) };
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteReview(reviewId) {
    if (!window.confirm("Delete your review for this shop?")) return;
    setDeletingId(reviewId);
    setError("");
    try {
      const response = await fetch(`/api/shops/${shopId}/reviews`, { method: "DELETE" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not delete your review.");
      setSubmitted(false);
      await loadReviews({ nextOffset: 0 });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className="mt-5 border-t border-[rgba(235,224,220,.14)] pt-4">
      <button type="button" aria-expanded={expanded} onClick={toggleReviews} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-bold text-[#d4ff19] hover:bg-white/[.06] hover:text-[#e3ff62] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19]">
        Customer reviews <span className="text-[#f3eff0]">({summary.count})</span>
        {summary.averageRating != null && <span className="text-[#d0c4c5]">· {Number(summary.averageRating).toFixed(1)} / 5</span>}
        <span aria-hidden="true" className="ml-1">{expanded ? "−" : "+"}</span>
      </button>

      {expanded && (
        <section aria-label="Customer reviews" className="mt-3 grid gap-3">
          {loading && reviews.length === 0 ? <p role="status" className="mb-0 text-sm text-[#d0c4c5]">Loading reviews…</p> : null}
          {!loading && reviews.length === 0 && !error ? <p className="mb-0 rounded-xl border border-white/10 bg-black/15 p-4 text-sm text-[#d0c4c5]">No reviews yet. Be the first to share your experience.</p> : null}
          {reviews.length > 0 && (
            <ul className="m-0 grid list-none gap-3 p-0">
              {reviews.map((review) => (
                <li key={review.id} className="rounded-xl border border-white/10 bg-black/15 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="mb-1 text-sm font-bold text-[#d4ff19]" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}<span className="sr-only"> {review.rating} out of 5</span></p>
                      <p className="mb-0 text-[11px] text-[#d0c4c5]">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(review.createdAt))}</p>
                    </div>
                    {review.isMine && canReview && <button type="button" onClick={() => deleteReview(review.id)} disabled={Boolean(deletingId)} className="inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-[#d0c4c5] hover:bg-white/[.06] hover:text-white disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">{deletingId === review.id ? "Deleting…" : "Delete your review"}</button>}
                  </div>
                  <p className="mb-0 mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#f3eff0]">{review.reviewText}</p>
                </li>
              ))}
            </ul>
          )}
          {hasMore && <button type="button" disabled={loading} onClick={() => loadReviews({ nextOffset: offset, append: true })} className="inline-flex min-h-10 w-fit items-center rounded-lg px-3 text-sm font-semibold text-[#d4ff19] hover:bg-white/[.06] disabled:opacity-50">{loading ? "Loading…" : "Load more reviews"}</button>}
          {error && <p role="alert" aria-live="polite" className="mb-0 rounded-lg border border-rose-300/25 bg-rose-950/30 p-3 text-sm text-rose-100">{error}</p>}
        </section>
      )}

      <details className="mt-3">
        <summary className="w-fit cursor-pointer rounded-lg px-2 py-2 text-sm font-bold text-[#d4ff19] hover:text-[#e3ff62] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19]">Write a review</summary>
        {!canReview ? (
          <div className="mt-3 rounded-xl border border-white/10 bg-black/15 p-4">
            <p className="mb-3 text-sm text-[#d0c4c5]">{isSignedIn ? "Shop reviews are available to customer accounts." : "Sign in with a customer account to review this shop."}</p>
            {!isSignedIn && <Link href={loginHref} className="inline-flex min-h-10 items-center rounded-xl bg-[#d4ff19] px-4 text-sm font-bold text-[#14170b] no-underline hover:bg-[#e3ff62]">Sign in</Link>}
          </div>
        ) : submitted ? (
          <p role="status" aria-live="polite" className="mb-0 mt-3 rounded-xl border border-[#d4ff19]/20 bg-[#d4ff19]/10 p-4 text-sm text-[#f3eff0]">Your review was submitted.</p>
        ) : hasReviewed ? (
          <p className="mb-0 mt-3 rounded-xl border border-white/10 bg-black/15 p-4 text-sm text-[#d0c4c5]">You have already reviewed this shop. You can delete your review above to leave a new one.</p>
        ) : (
          <form onSubmit={submit} className="mt-3 grid gap-4 rounded-xl border border-white/10 bg-black/15 p-4">
            <fieldset className="m-0 min-w-0 border-0 p-0">
              <legend className="mb-2 text-xs font-bold text-[#e1d7d8]">Your rating</legend>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value} className="relative grid size-10 cursor-pointer place-items-center rounded-lg hover:bg-white/[.06] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#d4ff19]">
                    <input type="radio" name="rating" value={value} required className="peer sr-only" />
                    <span aria-hidden="true" className="text-2xl leading-none text-[#d0c4c5]/55 transition-colors peer-checked:text-[#d4ff19]">★</span>
                    <span className="sr-only">{value} {value === 1 ? "star" : "stars"}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor={`shop-review-${shopId}`} className="mb-1.5 block text-xs font-bold text-[#e1d7d8]">Your review</label>
              <textarea id={`shop-review-${shopId}`} name="reviewText" required minLength={1} maxLength={1000} rows={4} placeholder="Share your experience with this shop" className="w-full resize-y rounded-xl border border-[rgba(235,224,220,.24)] bg-[#090a0e] px-3 py-2.5 text-sm text-[#f3eff0] placeholder:text-[#bdb0b1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]" />
              <p className="mb-0 mt-1 text-right text-[11px] text-[#d0c4c5]">Up to 1,000 characters</p>
            </div>
            {error && <p role="alert" aria-live="polite" className="mb-0 rounded-lg border border-rose-300/25 bg-rose-950/30 p-3 text-sm text-rose-100">{error}</p>}
            <button type="submit" disabled={loading} className="inline-flex min-h-11 w-fit items-center justify-center rounded-xl bg-[#d4ff19] px-4 text-sm font-bold text-[#14170b] transition-colors hover:bg-[#e3ff62] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none">{loading ? "Submitting…" : "Submit review"}</button>
          </form>
        )}
      </details>
    </div>
  );
}
