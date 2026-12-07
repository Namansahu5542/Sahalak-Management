"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const buttonClass = "inline-flex min-h-12 items-center justify-center rounded-[13px] bg-[#d4ff19] px-5 text-sm font-bold text-[#14170b] transition-colors hover:bg-[#e3ff62] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19] disabled:cursor-wait disabled:opacity-60";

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
    <section className="mt-5 rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)] sm:p-6" aria-labelledby="worker-profile-photo-title">
      <h2 id="worker-profile-photo-title" className="mb-2 text-lg font-bold">Worker profile photo</h2>
      <p className="mb-4 text-sm leading-relaxed text-[#d2c6c6]">Add a clear face photo so owners can recognize you. Your photo is stored privately and is separate from your identity document.</p>
      <div className="mb-4 flex items-center gap-4">
        {photoUrl ? (
          <Image src={photoUrl} alt="Your worker profile photo" width={84} height={84} unoptimized className="size-[84px] rounded-full border border-[#6ca4ff] object-cover" />
        ) : (
          <div className="grid size-[84px] shrink-0 place-items-center rounded-full border border-[#6ca4ff] bg-[#24477f] text-center text-xs text-[#d4ff19]" aria-label={hasPhoto ? "Photo preview is loading" : "No profile photo uploaded"}>
            {checking ? "Loading…" : hasPhoto ? "Refresh photo" : "No photo yet"}
          </div>
        )}
        <p className="mb-0 text-xs leading-relaxed text-[#d2c6c6]">JPEG, PNG or WebP. Up to 5 MB before processing; saved as a metadata-stripped WebP image.</p>
      </div>
      <form onSubmit={savePhoto} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="grid gap-1.5 text-sm font-semibold text-[#efedef]">
          {hasPhoto ? "Replace your photo" : "Choose a face photo"}
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || checking} required={!hasPhoto} className="min-h-11 w-full rounded-[13px] border border-[rgba(235,224,220,.24)] bg-[rgba(6,7,10,.42)] px-3 py-2 text-xs text-[#d2c6c6] file:mr-3 file:min-h-8 file:rounded-[9px] file:border-0 file:bg-[#24477f] file:px-3 file:text-xs file:font-semibold file:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19]" />
        </label>
        <button type="submit" disabled={busy || checking} className={buttonClass}>{busy ? "Saving photo…" : hasPhoto ? "Save replacement" : "Upload photo"}</button>
      </form>
      <p className="mb-0 mt-3 text-xs text-[#d2c6c6]">A profile photo cannot be removed, but you can replace it with another photo.</p>
      {error && <p role="alert" className="mb-0 mt-3 rounded-xl border border-rose-300/30 bg-rose-950/55 p-3 text-sm text-rose-100">{error}</p>}
      {message && <p role="status" className="mb-0 mt-3 rounded-xl border border-[#6ca4ff]/35 bg-[#24477f]/35 p-3 text-sm text-[#dce9ff]">{message}</p>}
    </section>
  );
}
