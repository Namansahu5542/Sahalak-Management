"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ageOnDate, WORKER_MAX_AGE, WORKER_MIN_AGE } from "@/app/lib/validation/age";

const fieldClass = "mt-2 min-h-12 w-full rounded-[13px] border border-[rgba(235,224,220,.24)] bg-[rgba(6,7,10,.42)] px-4 text-sm text-[#efedef] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19]";

export default function WorkerDateOfBirthPrompt() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveDateOfBirth(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setMessage("");

    const form = event.currentTarget;
    const dateOfBirth = String(new FormData(form).get("dateOfBirth") || "");
    const age = ageOnDate(dateOfBirth);
    if (age === null) {
      setError("Enter a valid date of birth that is not in the future.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/worker/date-of-birth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ dateOfBirth }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Could not save your date of birth.");
      if (age < WORKER_MIN_AGE || age > WORKER_MAX_AGE) {
        setMessage(`Your date of birth is saved. Worker access requires an age between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE}; contact support if you need help.`);
      }
      router.refresh();
    } catch (cause) {
      setError(cause.message || "Could not save your date of birth.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-5 rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)] sm:p-6" aria-labelledby="worker-dob-prompt-title">
      <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#d4ff19]">One-time account update</p>
      <h2 id="worker-dob-prompt-title" className="mb-2 text-xl font-bold">Add your date of birth</h2>
      <p className="mb-4 text-sm leading-relaxed text-[#d2c6c6]">Enter your actual date of birth to restore your account record. Until it is saved, the matching inbox and new applications are paused; your application history remains available. Only Sahalak admins can see your date of birth. Worker access is limited to ages {WORKER_MIN_AGE} to {WORKER_MAX_AGE}.</p>
      <form onSubmit={saveDateOfBirth} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label htmlFor="legacy-worker-date-of-birth" className="text-sm font-semibold text-[#efedef]">
          Date of birth
          <input id="legacy-worker-date-of-birth" name="dateOfBirth" type="date" autoComplete="bday" required className={fieldClass} />
        </label>
        <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center justify-center rounded-[13px] bg-[#d4ff19] px-5 text-sm font-bold text-[#14170b] hover:bg-[#e3ff62] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19] disabled:cursor-wait disabled:opacity-60">
          {busy ? "Saving…" : "Save date of birth"}
        </button>
      </form>
      {error && <p role="alert" className="mb-0 mt-3 rounded-xl border border-rose-300/30 bg-rose-950/55 p-3 text-sm text-rose-100">{error}</p>}
      {message && <p role="status" className="mb-0 mt-3 rounded-xl border border-[#6ca4ff]/35 bg-[#24477f]/35 p-3 text-sm text-[#dce9ff]">{message}</p>}
    </section>
  );
}
