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
  return <div className="flex flex-wrap items-center gap-3"><button type="button" role="switch" aria-checked={open} disabled={busy} onClick={toggle} className={`relative inline-flex h-9 min-w-32 items-center rounded-full border px-1 transition disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--r)] ${open ? "border-[var(--r)] bg-[var(--r)]" : "border-white/25 bg-black/35"}`}><span className={`absolute top-1 grid size-7 place-items-center rounded-full bg-black text-[10px] text-[var(--r)] shadow transition-transform ${open ? "translate-x-0" : "translate-x-[5.5rem]"}`} aria-hidden="true">●</span><span className={`w-full text-center text-xs font-bold ${open ? "pl-7 text-[var(--ink)]" : "pr-7 text-[var(--g)]"}`}>{busy ? "Saving…" : open ? "Shop is open" : "Shop is closed"}</span></button>{error ? <span role="alert" className="rounded-lg bg-rose-950/60 px-2 py-1 text-xs text-rose-100">{error}</span> : null}</div>;
}
