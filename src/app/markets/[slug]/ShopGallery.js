"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export default function ShopGallery({ shopName, storefrontImageUrl, media, className = "" }) {
  const dialogRef = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [zoom, setZoom] = useState(1);
  const galleryMedia = Array.isArray(media) ? media : [];
  const photos = [
    ...(storefrontImageUrl ? [{ id: "storefront", url: storefrontImageUrl, alt: `${shopName} storefront` }] : []),
    ...galleryMedia
      .filter((item) => item.kind === "image" && item.url)
      .map((item, index) => ({ id: item.id || `photo-${index}`, url: item.url, alt: `${shopName} gallery photo ${index + 1}` })),
  ];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedIndex !== null && !dialog.open) dialog.showModal();
    if (selectedIndex === null && dialog.open) dialog.close();
  }, [selectedIndex]);

  function openPhoto(index) {
    setZoom(1);
    setSelectedIndex(index);
  }

  function closeViewer() {
    if (dialogRef.current?.open) dialogRef.current.close();
    setSelectedIndex(null);
    setZoom(1);
  }

  function changeZoom(amount) {
    setZoom((current) => Math.min(4, Math.max(1, Math.round((current + amount) * 100) / 100)));
  }

  return (
    <>
      <div className={className}>
          {storefrontImageUrl && (
            <button
              type="button"
              onClick={() => openPhoto(0)}
              aria-label={`View ${shopName} storefront photo larger`}
              className="group relative flex min-h-[180px] w-full flex-1 cursor-zoom-in overflow-hidden rounded-[22px] border border-[rgba(235,224,220,.2)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#d4ff19] min-[900px]:h-full"
            >
              <Image src={storefrontImageUrl} alt={`${shopName} storefront`} width={640} height={400} unoptimized className="h-44 w-full object-cover transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transition-none min-[900px]:h-full" />
              <span className="absolute bottom-2 right-2 rounded-lg bg-black/75 px-2.5 py-1.5 text-[11px] font-semibold text-white">Select to zoom</span>
            </button>
          )}
          {!storefrontImageUrl && (
            <div role="img" aria-label="No shop photo available" className="grid min-h-[180px] flex-1 place-content-center gap-2 rounded-[22px] border border-[rgba(235,224,220,.2)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-6 text-center text-[13px] text-[#d0c4c5] min-[900px]:min-h-full">
              <svg className="mx-auto size-[42px] text-[#a8a4a4]" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="6" y="9" width="36" height="30" rx="4" stroke="currentColor" strokeWidth="2"/><circle cx="17" cy="19" r="3" stroke="currentColor" strokeWidth="2"/><path d="M9 34l10-10 6 6 5-5 9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <span>No shop photo available</span>
            </div>
          )}
          {galleryMedia.length > 0 && (
            <ul aria-label={`${shopName} photos and videos`} className="m-0 grid list-none grid-cols-2 gap-2 p-3 pb-0 sm:grid-cols-3">
              {galleryMedia.map((item, index) => (
                <li key={item.id} className="min-w-0 overflow-hidden rounded-xl border border-[rgba(235,224,220,.2)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))]">
                  {item.kind === "image" && item.url ? (
                    <button
                      type="button"
                      onClick={() => openPhoto((storefrontImageUrl ? 1 : 0) + galleryMedia.slice(0, index).filter((entry) => entry.kind === "image" && entry.url).length)}
                      aria-label={`View ${shopName} gallery photo ${index + 1} larger`}
                      className="group relative block w-full cursor-zoom-in overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#d4ff19]"
                    >
                      <Image src={item.url} alt={`${shopName} gallery photo ${index + 1}`} width={480} height={360} unoptimized sizes="(min-width: 640px) 190px, 44vw" className="aspect-[4/3] w-full object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none" />
                      <span className="sr-only">Select to zoom</span>
                    </button>
                  ) : item.kind === "video" && item.url ? (
                    <video src={item.url} controls preload="metadata" playsInline aria-label={`${shopName} gallery video`} className="aspect-[4/3] w-full bg-black object-cover" />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
      </div>

      <dialog
        ref={dialogRef}
        aria-label={`${shopName} photo viewer`}
        onClose={() => { setSelectedIndex(null); setZoom(1); }}
        onClick={(event) => { if (event.target === dialogRef.current) closeViewer(); }}
        className="fixed inset-0 m-auto h-[min(92dvh,900px)] w-[min(96vw,1200px)] max-w-none overflow-hidden rounded-2xl border border-white/15 bg-[#090a0e] p-0 text-[#f3eff0] backdrop:bg-black/85 backdrop:backdrop-blur-sm"
      >
        {selectedIndex !== null && photos[selectedIndex] && (
          <div className="flex h-full min-h-0 flex-col">
            <div className="flex min-h-14 items-center justify-between gap-3 border-b border-white/10 px-3 sm:px-5">
              <p className="mb-0 min-w-0 truncate text-sm font-semibold">{photos[selectedIndex].alt}</p>
              <button type="button" onClick={closeViewer} autoFocus aria-label="Close photo viewer" className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-2xl text-[#f3eff0] hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">×</button>
            </div>
            <div className="grid min-h-0 flex-1 place-items-center overflow-auto bg-black/40 p-3 sm:p-6">
              <Image
                src={photos[selectedIndex].url}
                alt={photos[selectedIndex].alt}
                width={1600}
                height={1200}
                unoptimized
                draggable={false}
                className="max-h-[calc(92dvh-150px)] max-w-full select-none object-contain transition-transform duration-150 motion-reduce:transition-none"
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
            <div className="flex min-h-16 items-center justify-center gap-2 border-t border-white/10 px-3">
              <button type="button" onClick={() => changeZoom(-0.5)} disabled={zoom <= 1} aria-label="Zoom out" className="min-h-11 min-w-11 rounded-xl border border-white/15 text-lg font-bold disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">−</button>
              <span aria-live="polite" className="min-w-16 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
              <button type="button" onClick={() => changeZoom(0.5)} disabled={zoom >= 4} aria-label="Zoom in" className="min-h-11 min-w-11 rounded-xl border border-white/15 text-lg font-bold disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">+</button>
              <button type="button" onClick={() => setZoom(1)} disabled={zoom === 1} className="ml-2 min-h-11 rounded-xl px-3 text-xs font-semibold text-[#d0c4c5] hover:bg-white/10 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">Reset</button>
              {photos.length > 1 && <span className="ml-2 text-xs text-[#d0c4c5]">{selectedIndex + 1} / {photos.length}</span>}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
