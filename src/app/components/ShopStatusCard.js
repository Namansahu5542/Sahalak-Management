import Link from "next/link";

const COPY = {
  pending: {
    label: "Under review",
    tone: "border-[#B99D73]/50 bg-[#B99D73]/15 text-[#B99D73]",
    text: "We received your shop details. An admin will check them soon. You don't need to do anything.",
  },
  verified: {
    label: "Approved",
    tone: "border-[#8fd19e]/40 bg-[#8fd19e]/10 text-[#8fd19e]",
    text: "Your shop is approved. It will appear to customers once its market goes live.",
  },
  rejected: {
    label: "Needs changes",
    tone: "border-[#ffb2a8]/40 bg-[#ffb2a8]/10 text-[#ffb2a8]",
    text: "Your shop was not approved yet. Fix the points below and save it again to send it for another review.",
  },
};

export default function ShopStatusCard({ shop, justSubmitted = false, justUpdated = false }) {
  if (!shop) {
    return (
      <section aria-label="Your shop" className="rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5">
        <h2 className="mb-1 text-lg font-bold">You have not added a shop yet</h2>
        <p className="mb-4 text-sm text-[#F5F3EF]/60">Add your shop so customers and workers can find it.</p>
        <Link href="/owner/setup" className="inline-flex h-11 items-center rounded-xl bg-[#B99D73] px-5 text-sm font-bold text-[#090907] no-underline hover:bg-[#cfb894]">Set up your shop</Link>
      </section>
    );
  }

  const copy = COPY[shop.status] ?? COPY.pending;
  return (
    <section aria-label="Your shop" className="rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5">
      {justUpdated ? <p role="status" className="mb-4 rounded-xl border border-[#8fd19e]/30 bg-[#8fd19e]/10 p-3 text-xs text-[#8fd19e]">Saved. Your changes are live.</p> : null}
      {justSubmitted ? <p role="status" className="mb-4 rounded-xl border border-[#8fd19e]/30 bg-[#8fd19e]/10 p-3 text-xs text-[#8fd19e]">Saved. Your shop was sent for review.</p> : null}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="mb-0 text-lg font-bold tracking-[-.03em]">{shop.shopName}</h2>
        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.12em] ${copy.tone}`}>{copy.label}</span>
      </div>
      <p className="mb-1 text-xs text-[#F5F3EF]/60">{shop.marketName ? shop.marketName : "No market chosen"}{shop.roadName ? ` · ${shop.roadName}` : ""}</p>
      <p className="mb-3 text-sm text-[#F5F3EF]/70">{copy.text}</p>
      {shop.status === "rejected" && shop.rejectionReason ? (
        <p className="mb-3 rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-sm text-[#ffc4bc]"><span className="font-semibold">Reason: </span>{shop.rejectionReason}</p>
      ) : null}
      <Link href="/owner/setup" className="text-xs font-semibold text-[#B99D73]">{shop.status === "rejected" ? "Edit and resubmit →" : "Edit shop details →"}</Link>
    </section>
  );
}