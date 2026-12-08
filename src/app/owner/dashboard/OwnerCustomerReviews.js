"use client";

import { useRouter } from "next/navigation";

export default function OwnerCustomerReviews({ initialData }) {
  const router = useRouter();
  const { reviews, summary } = initialData;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="mb-2 text-2xl font-bold tracking-tight">Customer reviews</h2>
          <p className="mb-0 text-sm text-[var(--g)]/75">
            {summary.count} {summary.count === 1 ? "review" : "reviews"}
            {summary.averageRating != null ? ` · ${Number(summary.averageRating).toFixed(1)} out of 5` : ""}
          </p>
        </div>
        <button type="button" onClick={() => router.refresh()} className="inline-flex min-h-10 items-center rounded-full border border-[var(--owner-border)] px-4 text-sm font-semibold text-[var(--g)] hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--r)]">
          Refresh reviews
        </button>
      </div>

      {reviews.length ? (
        <ul className="m-0 grid list-none gap-3 p-0">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-2xl border border-[var(--owner-border)] bg-[var(--c)]/55 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="mb-0 font-bold text-[var(--r)]" aria-label={`${review.rating} out of 5 stars`}>
                  {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                  <span className="sr-only"> {review.rating} out of 5</span>
                </p>
                <time className="text-xs text-[var(--owner-muted)]" dateTime={new Date(review.createdAt).toISOString()}>
                  {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(review.createdAt))}
                </time>
              </div>
              <p className="mb-0 mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--g)]">{review.reviewText}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-[var(--c)]/55 p-4 text-sm text-[var(--g)]/70">No customer reviews yet. Reviews will appear here after customers submit them on your public shop page.</p>
      )}
      {reviews.length === 100 ? <p className="mb-0 mt-4 text-xs text-[var(--owner-muted)]">Showing the latest 100 reviews.</p> : null}
    </div>
  );
}
