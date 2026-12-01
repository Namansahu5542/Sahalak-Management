"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ACTIONS = {
  draft: [{ to: "active", label: "Make live", primary: true, confirm: "Customers will be able to see this market and its approved shops. Continue?" }],
  active: [
    { to: "draft", label: "Move back to draft" },
    { to: "archived", label: "Archive", confirm: "Archived markets are hidden from owners and customers. Continue?" },
  ],
  archived: [{ to: "draft", label: "Restore to draft" }],
};

export default function MarketStatusButtons({ marketId, status }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function change(action) {
    if (action.confirm && !window.confirm(action.confirm)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/markets/${marketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: action.to }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not change the market.");
      router.refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {(ACTIONS[status] || []).map((action) => (
          <button key={action.to} type="button" disabled={busy} onClick={() => change(action)}
            className={`inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs font-bold transition disabled:cursor-wait disabled:opacity-60 ${action.primary ? "bg-[#B99D73] text-[#090907] hover:bg-[#cfb894]" : "border border-[#6C5636] text-[#F5F3EF]/80 hover:border-[#B99D73]"}`}>
            {action.label}
          </button>
        ))}
      </div>
      <p role="alert" aria-live="polite" className={error ? "mb-0 mt-3 rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]" : "sr-only"}>{error}</p>
    </div>
  );
}
