"use client";

import { useState } from "react";

export default function CopyPublicLink({ href }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try { await navigator.clipboard.writeText(new URL(href, window.location.origin).toString()); setMessage("Link copied"); }
    catch { setMessage("Copy is unavailable in this browser"); }
  }
  function share() {
    const url = new URL(href, window.location.origin).toString();
    window.open(`https://wa.me/?text=${encodeURIComponent(`Find the market: ${url}`)}`, "_blank", "noopener,noreferrer");
  }
  return <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={copy} className="min-h-11 rounded-full border border-[var(--g)] px-4 text-sm font-semibold text-[var(--g)] hover:bg-[var(--c)]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--g)]">Copy market link</button><button type="button" onClick={share} className="min-h-11 rounded-full border border-[var(--g)] px-4 text-sm font-semibold text-[var(--g)] hover:bg-[var(--c)]/60">Share on WhatsApp</button>{message ? <span role="status" className="text-xs text-[var(--g)]">{message}</span> : null}</div>;
}
