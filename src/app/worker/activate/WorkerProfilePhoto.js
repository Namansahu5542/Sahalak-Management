"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] disabled:cursor-wait disabled:opacity-60";

export default function WorkerProfilePhoto() {
  const [photoUrl, setPhotoUrl] = useState(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/worker/profile-photo", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || "Could not load your profile photo.");
        if (active) {
          setPhotoUrl(result.photoUrl || null);
          setHasPhoto(Boolean(result.hasPhoto));
        }
      })
      .catch((cause) => { if (active) setError(cause.message || "Could not load your profile photo."); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  async function savePhoto(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setMessage("");
    const file = form.elements.namedItem("photo")?.files?.[0];
    if (!file) {
      setError("Choose a face photo first.");
      return;
    }

    const formData = new FormData();
    formData.set("photo", file);
    setBusy(true);
    try {
      const response = await fetch("/api/worker/profile-photo", {
        method: "POST",
        body: formData,
        cache: "no-store",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Could not save your profile photo.");
      setPhotoUrl(result.photoUrl || null);
      setHasPhoto(true);
      setMessage("Your profile photo was saved. You can replace it whenever you need to.");
      form.reset();
    } catch (cause) {
      setError(cause.message || "Could not save your profile photo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-5 rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6" aria-labelledby="worker-profile-photo-title">
      <h2 id="worker-profile-photo-title" className="mb-2 text-lg font-bold">Worker profile photo</h2>
      <p className="mb-4 text-sm leading-relaxed text-[#C3CBC6]">Add a clear face photo so owners can recognize you. Your photo is stored privately and is separate from your identity document.</p>
      <div className="mb-4 flex items-center gap-4">
        {photoUrl ? (
          <Image src={photoUrl} alt="Your worker profile photo" width={96} height={96} unoptimized className="size-24 rounded-full border border-white/15 object-cover" />
        ) : (
          <div className="grid size-24 shrink-0 place-items-center rounded-full border border-dashed border-white/25 bg-white/[.03] text-center text-xs text-[#9EAAA3]" aria-label={hasPhoto ? "Photo preview is loading" : "No profile photo uploaded"}>
            {checking ? "Loading…" : hasPhoto ? "Refresh photo" : "No photo yet"}
          </div>
        )}
        <p className="mb-0 text-xs leading-relaxed text-[#9EAAA3]">JPEG, PNG or WebP. Up to 5 MB before processing; saved as a metadata-stripped WebP image.</p>
      </div>
      <form onSubmit={savePhoto} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="grid gap-1.5 text-sm font-semibold text-[#F5F5F2]">
          {hasPhoto ? "Replace your photo" : "Choose a face photo"}
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || checking} required={!hasPhoto} className="min-h-11 w-full rounded-xl border border-white/15 bg-[#06110C] px-3 py-2 text-xs text-[#C3CBC6] file:mr-3 file:min-h-8 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:text-xs file:font-semibold file:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]" />
        </label>
        <button type="submit" disabled={busy || checking} className={buttonClass}>{busy ? "Saving photo…" : hasPhoto ? "Save replacement" : "Upload photo"}</button>
      </form>
      <p className="mb-0 mt-3 text-xs text-[#9EAAA3]">A profile photo cannot be removed, but you can replace it with another photo.</p>
      {error && <p role="alert" className="mb-0 mt-3 rounded-xl border border-[#ffb6ae]/30 bg-[#A31C1B]/10 p-3 text-sm text-[#ffd2cc]">{error}</p>}
      {message && <p role="status" className="mb-0 mt-3 rounded-xl border border-[#76B889]/25 bg-[#76B889]/10 p-3 text-sm text-[#B9E4C5]">{message}</p>}
    </section>
  );
}
