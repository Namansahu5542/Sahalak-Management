"use client";

import { useState } from "react";

const fieldClass = "flex min-h-11 items-center gap-3 rounded-xl border border-[rgba(235,224,220,.21)] bg-[rgba(6,7,10,.35)] px-3 py-2 text-sm text-[#efedef]";
const buttonClass = "inline-flex min-h-12 items-center justify-center rounded-[13px] bg-[#d4ff19] px-5 text-sm font-bold text-[#14170b] transition-colors hover:bg-[#e3ff62] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-60";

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
      <section className="rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)] sm:p-6" aria-labelledby="worker-preferences-title">
      <h2 id="worker-preferences-title" className="mb-2 text-lg font-bold">Work preferences</h2>
      <p className="mb-5 text-sm leading-relaxed text-[#d2c6c6]">Choose at least one active market and one work type. The pause setting controls matching in-app, email, and push alerts across your account.</p>
      <form onSubmit={save} className="space-y-5">
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-sm font-semibold">Markets</legend>
          {initialPreferences.markets.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {initialPreferences.markets.map((market) => (
                <label key={market.id} className={`${fieldClass} worker-option`}>
                  <input type="checkbox" checked={marketIds.includes(market.id)} onChange={() => toggle(market.id, marketIds, setMarketIds)} className="h-4 w-4 accent-[#d4ff19] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19]" />
                  <span>{market.name}</span>
                </label>
              ))}
            </div>
          ) : <p className="mb-0 rounded-xl border border-white/15 p-3 text-sm text-[#d2c6c6]">There are no active markets to choose yet.</p>}
        </fieldset>

        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-sm font-semibold">Work types</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {initialPreferences.availableWorkTypes.map((workType) => (
              <label key={workType} className={`${fieldClass} worker-option`}>
                <input type="checkbox" checked={workTypes.includes(workType)} onChange={() => toggle(workType, workTypes, setWorkTypes)} className="h-4 w-4 accent-[#d4ff19] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19]" />
                <span>{workType}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className={`${fieldClass} worker-option w-fit`}>
          <input type="checkbox" checked={alertsPaused} onChange={(event) => setAlertsPaused(event.target.checked)} className="h-4 w-4 accent-[#d4ff19] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19]" />
          <span>Pause matching alerts</span>
        </label>
        {error && <p role="alert" className="mb-0 rounded-xl border border-rose-300/30 bg-rose-950/55 p-3 text-sm text-rose-100">{error}</p>}
        {message && <p role="status" className="mb-0 rounded-xl border border-[#6ca4ff]/35 bg-[#24477f]/35 p-3 text-sm text-[#dce9ff]">{message}</p>}
        <button type="submit" disabled={busy || initialPreferences.markets.length === 0} className={buttonClass}>{busy ? "Saving…" : "Save preferences"}</button>
      </form>
    </section>
  );
}
