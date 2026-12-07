"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_GALLERY_PHOTO_BYTES, MAX_GALLERY_VIDEO_BYTES, MAX_PHOTOS_PER_SHOP, MAX_VIDEOS_PER_SHOP } from "@/app/lib/shops/dashboard-constants";

function uploadWithProgress(url, { method = "POST", body, headers = {}, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100)); };
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.onload = () => resolve({ ok: xhr.status >= 200 && xhr.status < 300, json: async () => { try { return JSON.parse(xhr.responseText); } catch { return {}; } } });
    xhr.send(body);
  });
}

function fileSignature(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const b = new Uint8Array(reader.result);
      const png = b.length >= 8 && [137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v);
      const jpg = b[0]===255&&b[1]===216&&b[2]===255;
      const webp = String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP";
      const mp4 = String.fromCharCode(...b.slice(4,8))==="ftyp";
      const webm = b[0]===0x1a&&b[1]===0x45&&b[2]===0xdf&&b[3]===0xa3;
      resolve((png&&"image/png")||(jpg&&"image/jpeg")||(webp&&"image/webp")||(mp4&&"video/mp4")||(webm&&"video/webm")||null);
    };
    reader.onerror = () => resolve(null);
    reader.readAsArrayBuffer(file.slice(0, 32));
  });
}

export default function OwnerMediaGallery({ initialMedia }) {
  const [items, setItems] = useState(initialMedia);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const input = useRef(null);
  const objectUrls = useRef(new Set());
  const counts = useMemo(() => items.reduce((out,item)=>({...out,[item.kind]:out[item.kind]+1}),{image:0,video:0}),[items]);
  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  async function add(file) {
    setError("");
    if (!file) return;
    const kind = file.type.startsWith("image/") ? "image" : "video";
    if (kind === "image" && file.size > MAX_GALLERY_PHOTO_BYTES) return setError("Photos must be 5 MB or smaller.");
    if (kind === "video" && file.size > MAX_GALLERY_VIDEO_BYTES) return setError("Videos must be 20 MB or smaller.");
    if ((kind === "image" && counts.image >= MAX_PHOTOS_PER_SHOP) || (kind === "video" && counts.video >= MAX_VIDEOS_PER_SHOP)) return setError(kind === "image" ? `You can add up to ${MAX_PHOTOS_PER_SHOP} photos.` : `You can add up to ${MAX_VIDEOS_PER_SHOP} videos.`);
    const signature = await fileSignature(file);
    if (signature !== file.type || !(kind === "image" ? ["image/jpeg","image/png","image/webp"] : ["video/mp4","video/webm"]).includes(file.type)) return setError("This file does not match a supported photo or video type.");
    const localUrl = URL.createObjectURL(file);
    objectUrls.current.add(localUrl);
    const temporaryId = `local-${crypto.randomUUID()}`;
    setItems((current) => [{ id: temporaryId, kind, url: localUrl, contentType: file.type, sizeBytes: file.size, localUrl, uploading: true }, ...current]);
    setBusy(true); setProgress(0);
    try {
      let response;
      if (kind === "image") {
        const form = new FormData(); form.append("kind", "image"); form.append("file", file);
        response = await uploadWithProgress("/api/owner/shop/media", { body: form, onProgress: setProgress });
      } else {
        const signed = await fetch("/api/owner/shop/media/video-url", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ contentType: file.type, size: file.size }) });
        const ticket = await signed.json(); if (!signed.ok) throw new Error(ticket.error || "Could not start the upload.");
        const uploaded = await uploadWithProgress(ticket.signedUrl, { method: "PUT", headers: { "content-type": file.type, "x-upsert": "false" }, body: file, onProgress: (amount) => setProgress(Math.round(amount * 0.9)) });
        if (!uploaded.ok) throw new Error("The video upload failed. Check your connection and try again.");
        setProgress(75);
        response = await fetch("/api/owner/shop/media/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path: ticket.path, contentType: file.type }) });
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this media.");
      setProgress(100);
      setItems((current) => current.map((item) => item.id === temporaryId ? { ...result.media, localUrl: null, uploading: false } : item));
      URL.revokeObjectURL(localUrl); objectUrls.current.delete(localUrl);
    } catch (cause) { setItems((current) => current.filter((item) => item.id !== temporaryId)); URL.revokeObjectURL(localUrl); objectUrls.current.delete(localUrl); setError(cause.message); }
    finally { setBusy(false); setProgress(0); if (input.current) input.current.value = ""; }
  }

  async function remove(item) {
    if (item.uploading) return;
    setError("");
    const previous = items;
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    if (item.localUrl) { URL.revokeObjectURL(item.localUrl); objectUrls.current.delete(item.localUrl); }
    const response = await fetch(`/api/owner/shop/media/${item.id}`, { method: "DELETE" });
    if (!response.ok) { const result = await response.json().catch(()=>({})); setItems(previous); setError(result.error || "Could not remove this item."); }
  }

  return <div>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-1 text-xs font-semibold text-[var(--owner-muted)]">Manage your storefront media</p><h2 className="mb-1 text-2xl font-bold tracking-tight text-[var(--g)]">Photos and videos</h2><p className="mb-0 text-sm text-[var(--owner-muted)]">Show customers what your shop looks like. New media appears as soon as it is saved.</p></div><div className="flex gap-2"><span className="rounded-full border border-[var(--owner-blue)]/60 bg-[var(--owner-blue-bg)] px-3 py-2 text-xs font-semibold text-[var(--g)]">Photos {counts.image}/{MAX_PHOTOS_PER_SHOP}</span><span className="rounded-full border border-[var(--owner-blue)]/60 bg-[var(--owner-blue-bg)] px-3 py-2 text-xs font-semibold text-[var(--g)]">Videos {counts.video}/{MAX_VIDEOS_PER_SHOP}</span></div></div>
    <div className="mb-4 grid min-h-[300px] place-items-center rounded-[24px] border-2 border-dashed border-[var(--owner-blue)]/80 bg-black/10 px-5 py-8 text-center">
      <div className="max-w-xl"><span className="mx-auto mb-3 grid size-16 place-items-center rounded-full border border-[var(--owner-blue)] bg-[var(--owner-blue-bg)] text-3xl text-[var(--r)]" aria-hidden="true">▣</span><h3 className="mb-1 text-xl font-bold text-[var(--g)]">{items.length ? "Add more photos or videos" : "Add your first photo"}</h3><p className="mb-4 text-sm text-[var(--owner-muted)]">Choose a storefront, product, or inside-shop image to help customers recognize your shop.</p><label className="inline-flex min-h-12 cursor-pointer items-center rounded-full bg-[var(--r)] px-5 text-sm font-extrabold text-[var(--ink)] hover:brightness-105 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--g)]">＋ Add a photo or video<input ref={input} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" className="sr-only" disabled={busy} onChange={(event)=>add(event.target.files?.[0])}/></label><p className="mb-0 mt-4 text-xs text-[var(--owner-muted)]">Photos: JPG, PNG or WebP, up to 5 MB · Videos: MP4 or WebM, up to 20 MB</p></div>
    </div>
    <p className="mb-4 rounded-xl border border-[var(--owner-border)] bg-white/5 px-4 py-3 text-xs text-[var(--owner-muted)]"><span className="mr-2 inline-grid size-5 place-items-center rounded-full bg-[var(--g)] text-[var(--ink)]" aria-hidden="true">i</span>Videos can contain location details from your phone.</p>
    {busy ? <div className="mb-4 h-2 overflow-hidden rounded-full bg-[var(--c)]" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-[var(--r)] transition-all" style={{width:`${Math.max(progress,18)}%`}}/></div> : null}
    {error ? <p role="alert" className="mb-4 rounded-xl border border-rose-300/30 bg-rose-950/55 p-3 text-sm text-rose-100">{error}</p> : null}
    {items.length ? <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3">{items.map((item)=><li key={item.id} className="group relative overflow-hidden rounded-2xl border border-[var(--owner-border)] bg-black/20">{item.kind==="image"?<Image src={item.localUrl||item.url} alt="Shop gallery photo" width={480} height={360} unoptimized className="h-40 w-full object-cover"/>:<video src={item.localUrl||item.url} controls className="h-40 w-full object-cover"/>}<div className="flex items-center justify-between gap-2 p-2"><span className="text-xs font-medium text-[var(--g)]">{item.uploading?"Uploading…":item.kind==="image"?"Photo":"Video"}</span><button type="button" disabled={item.uploading} onClick={()=>remove(item)} aria-label="Remove gallery item" className="min-h-11 min-w-11 rounded-full border border-white/20 bg-black/50 text-sm font-bold text-[var(--g)] disabled:opacity-50">×</button></div></li>)}</ul>:null}
  </div>;
}
