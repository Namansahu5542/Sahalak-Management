"use client";

import { useState } from "react";

const fieldClass = "flex min-h-11 items-center gap-3 rounded-xl border border-white/15 bg-[#101915] px-3 py-2 text-sm text-[#F5F5F2]";
const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-60";

export default function WorkerPreferencesForm({ initialPreferences }) {
  const [marketIds, setMarketIds] = useState(initialPreferences.marketIds);
  const [workTypes, setWorkTypes] = useState(initialPreferences.workTypes);
  const [alertsPaused, setAlertsPaused] = useState(initialPreferences.alertsPaused);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function toggle(value, selected, update) {
    update(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (marketIds.length === 0 || workTypes.length === 0) {
      setError("Choose at least one market and one work type.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/worker/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ marketIds, workTypes, alertsPaused }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Could not save your preferences.");
      setMessage("Your worker preferences were saved.");
    } catch (cause) {
      setError(cause.message || "Could not save your preferences.");
    } finally {
      setBusy(false);
    }
  }

  return (
      <section className="rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6" aria-labelledby="worker-preferences-title">
      <h2 id="worker-preferences-title" className="mb-2 text-lg font-bold">Work preferences</h2>
      <p className="mb-5 text-sm leading-relaxed text-[#C3CBC6]">Choose at least one active market and one work type. Matching alerts are not available yet; your pause setting will apply when matching is added.</p>
      <form onSubmit={save} className="space-y-5">
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-sm font-semibold">Markets</legend>
          {initialPreferences.markets.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {initialPreferences.markets.map((market) => (
                <label key={market.id} className={fieldClass}>
                  <input type="checkbox" checked={marketIds.includes(market.id)} onChange={() => toggle(market.id, marketIds, setMarketIds)} className="h-4 w-4 accent-[#A31C1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]" />
                  <span>{market.name}</span>
                </label>
              ))}
            </div>
          ) : <p className="mb-0 rounded-xl border border-white/15 p-3 text-sm text-[#C3CBC6]">There are no active markets to choose yet.</p>}
        </fieldset>

        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-sm font-semibold">Work types</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {initialPreferences.availableWorkTypes.map((workType) => (
              <label key={workType} className={fieldClass}>
                <input type="checkbox" checked={workTypes.includes(workType)} onChange={() => toggle(workType, workTypes, setWorkTypes)} className="h-4 w-4 accent-[#A31C1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]" />
                <span>{workType}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className={`${fieldClass} w-fit`}>
          <input type="checkbox" checked={alertsPaused} onChange={(event) => setAlertsPaused(event.target.checked)} className="h-4 w-4 accent-[#A31C1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]" />
          <span>Pause matching alerts</span>
        </label>
        {error && <p role="alert" className="mb-0 rounded-xl border border-[#ffb6ae]/30 bg-[#A31C1B]/10 p-3 text-sm text-[#ffd2cc]">{error}</p>}
        {message && <p role="status" className="mb-0 rounded-xl border border-[#76B889]/25 bg-[#76B889]/10 p-3 text-sm text-[#B9E4C5]">{message}</p>}
        <button type="submit" disabled={busy || initialPreferences.markets.length === 0} className={buttonClass}>{busy ? "Saving…" : "Save preferences"}</button>
      </form>
    </section>
  );
}
