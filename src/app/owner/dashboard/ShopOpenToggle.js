"use client";

import { useState } from "react";

export default function ShopOpenToggle({ initialOpen }) {
  const [open, setOpen] = useState(initialOpen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function toggle() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/owner/shop/open", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ isOpen: !open }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update shop hours.");
      setOpen(result.isOpen);
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }
  return <div className="flex flex-wrap items-center gap-3"><button type="button" role="switch" aria-checked={open} disabled={busy} onClick={toggle} className="relative inline-flex h-11 min-w-28 items-center rounded-full border border-[var(--g)] bg-[var(--g)] px-1 transition disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--g)]"><span className={`grid size-8 place-items-center rounded-full text-xs transition-transform ${open ? "translate-x-16 bg-[var(--c)] text-[var(--g)]" : "translate-x-0 bg-[var(--r)] text-[var(--ink)]"}`}>●</span><span className={`absolute text-xs font-bold text-[var(--c)] ${open ? "left-3" : "right-3"}`}>{busy ? "Saving" : open ? "Open" : "Closed"}</span></button>{error ? <span role="alert" className="rounded-lg bg-[var(--r)]/15 px-2 py-1 text-xs text-[var(--ink)]">{error}</span> : null}</div>;
}
