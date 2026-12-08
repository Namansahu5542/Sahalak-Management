"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const inputClass = "mt-1 min-h-11 w-full rounded-xl border border-white/15 bg-[#101113] px-3 text-sm text-white placeholder:text-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B99D73]";

export default function CreateMarketForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");

  async function submit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setError("");
    setCreated("");
    try {
      const response = await fetch("/api/admin/markets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: form.get("city"),
          areaName: form.get("areaName"),
          marketName: form.get("marketName"),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not create the market.");
      formElement.reset();
      setCreated(`Market created as draft: /markets/${result.slug}`);
      router.refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-7 rounded-2xl border border-white/10 bg-[#191a1e] p-5 sm:p-6">
      <h2 className="mb-1 text-lg font-bold">Add a market</h2>
      <p className="mb-4 text-sm leading-relaxed text-[#c8c6c0]">New markets start as drafts. Add their stall layout before making them live.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-semibold text-[#dedcd7]">City<input name="city" required maxLength={100} className={inputClass} placeholder="Lucknow" /></label>
        <label className="text-xs font-semibold text-[#dedcd7]">Area or locality<input name="areaName" required maxLength={100} className={inputClass} placeholder="Rajajipuram" /></label>
        <label className="text-xs font-semibold text-[#dedcd7]">Market name<input name="marketName" required maxLength={120} className={inputClass} placeholder="Para market" /></label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="inline-flex min-h-10 items-center rounded-xl bg-[#B99D73] px-4 text-xs font-bold text-[#090907] transition hover:bg-[#cfb894] disabled:cursor-wait disabled:opacity-60">{busy ? "Creating…" : "Create draft market"}</button>
        <p role="status" aria-live="polite" className={created ? "mb-0 text-xs text-[#8fd19e]" : "sr-only"}>{created}</p>
      </div>
      <p role="alert" aria-live="polite" className={error ? "mb-0 mt-3 rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]" : "sr-only"}>{error}</p>
    </form>
  );
}
