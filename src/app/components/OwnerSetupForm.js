"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  fieldErrorsFromIssues,
  MAX_CATEGORIES,
  shopFormToObject,
  shopSetupSchema,
} from "@/app/lib/validation/shop";

const inputClass = "mt-1 h-10 w-full rounded-xl border border-[#4E342E]/25 bg-[#F8F4E7]/75 px-3 text-sm text-[#4E342E] outline-none placeholder:text-[#4E342E]/45 transition focus:border-[#CC5500] focus:ring-2 focus:ring-[#CC5500]/20";

export default function OwnerSetupForm({ markets, categories }) {
  const router = useRouter();
  const [marketId, setMarketId] = useState("");
  const [stallId, setStallId] = useState("");
  const [stalls, setStalls] = useState([]);
  const [loadingStalls, setLoadingStalls] = useState(false);
  const [stallLoadError, setStallLoadError] = useState("");
  const [categoryIds, setCategoryIds] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let pointerX = 50;
    let pointerY = 48;
    let tick = 0;
    let running = true;

    const applyLight = () => {
      frame = 0;
      root.style.setProperty("--setup-light-x", `${pointerX}%`);
      root.style.setProperty("--setup-light-y", `${pointerY}%`);
    };
    const moveLight = (event) => {
      pointerX = (event.clientX / Math.max(window.innerWidth, 1)) * 100;
      pointerY = (event.clientY / Math.max(window.innerHeight, 1)) * 100;
      if (!frame && !reduceMotion.matches) frame = window.requestAnimationFrame(applyLight);
    };
    const drift = () => {
      if (!running) return;
      tick += 0.006;
      root.style.setProperty("--setup-drift-x", `${68 + Math.sin(tick) * 12}%`);
      root.style.setProperty("--setup-drift-y", `${36 + Math.cos(tick * 0.8) * 15}%`);
      window.setTimeout(drift, 80);
    };

    window.addEventListener("pointermove", moveLight, { passive: true });
    if (!reduceMotion.matches) drift();
    return () => {
      running = false;
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", moveLight);
      root.style.removeProperty("--setup-light-x");
      root.style.removeProperty("--setup-light-y");
      root.style.removeProperty("--setup-drift-x");
      root.style.removeProperty("--setup-drift-y");
    };
  }, []);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (!marketId) return undefined;

    const controller = new AbortController();
    fetch(`/api/owner/shop/options?marketId=${encodeURIComponent(marketId)}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Could not load this market's stalls.");
        return result.stalls || [];
      })
      .then(setStalls)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setStallLoadError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingStalls(false);
      });

    return () => controller.abort();
  }, [marketId]);

  function chooseMarket(value) {
    setMarketId(value);
    setStallId("");
    setStalls([]);
    setStallLoadError("");
    setLoadingStalls(Boolean(value));
  }

  function choosePhoto(event) {
    const file = event.target.files?.[0] || null;
    setPhoto(file);
    setPreview(file ? URL.createObjectURL(file) : "");
  }

  function toggleCategory(categoryId) {
    setCategoryIds((selected) => selected.includes(categoryId)
      ? selected.filter((id) => id !== categoryId)
      : selected.length < MAX_CATEGORIES ? [...selected, categoryId] : selected);
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    const parsed = shopSetupSchema.safeParse(shopFormToObject(formData));
    if (!parsed.success) {
      setFieldErrors(fieldErrorsFromIssues(parsed.error.issues));
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/owner/shop", { method: "POST", body: formData });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        throw new Error(result.error || "Could not save your shop details.");
      }
      router.replace("/dashboard/Home?shop=setup-complete");
      router.refresh();
    } catch (requestError) {
      setError(requestError.message || "Could not save your shop details. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const field = (key, label, props = {}) => (
    <label className="block text-xs font-semibold text-[#4E342E]/90" htmlFor={`shop-${key}`}>
      {label}
      <input id={`shop-${key}`} name={key} className={inputClass} aria-invalid={Boolean(fieldErrors[key])} aria-describedby={fieldErrors[key] ? `shop-${key}-error` : undefined} {...props} />
      {fieldErrors[key] ? <span id={`shop-${key}-error`} className="mt-1 block text-[10px] font-medium text-red-700">{fieldErrors[key]}</span> : null}
    </label>
  );

  return (
    <form onSubmit={submit} className="grid gap-x-3.5 gap-y-3 sm:grid-cols-2" noValidate>
      <div className="mb-1 sm:col-span-2">
        <span className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#CC5500]">Owner setup · Step 1 of 1</span>
        <h2 className="mb-1 mt-2 text-2xl font-extrabold tracking-[-.055em] text-[#4E342E]">Tell us about your shop</h2>
        <p className="mb-0 text-xs leading-relaxed text-[#4E342E]/70">Add a few details so customers and nearby workers can find you.</p>
      </div>
      <div className="sm:col-span-2">{field("shopName", "Business or shop name", { autoComplete: "organization", maxLength: 100, placeholder: "e.g. Naman Garments", required: true })}</div>

      <label className="block text-xs font-semibold text-[#4E342E]/90" htmlFor="shop-marketId">
        Market
        <select id="shop-marketId" name="marketId" value={marketId} onChange={(event) => chooseMarket(event.target.value)} className={`${inputClass} appearance-none`} aria-invalid={Boolean(fieldErrors.marketId)} aria-describedby={fieldErrors.marketId ? "shop-marketId-error" : undefined}>
          <option value="" className="bg-[#F8F4E7]">Choose a market</option>
          {markets.map((market) => <option key={market.id} value={market.id} className="bg-[#F8F4E7]">{market.name} · {market.areaName}, {market.city}</option>)}
        </select>
        {fieldErrors.marketId ? <span id="shop-marketId-error" className="mt-1 block text-[10px] font-medium text-red-700">{fieldErrors.marketId}</span> : null}
        {markets.length === 0 ? <span className="mt-1 block text-[10px] text-[#4E342E]/60">No markets are available yet.</span> : null}
      </label>

      <label className="block text-xs font-semibold text-[#4E342E]/90" htmlFor="shop-stallId">
        Lane and stall
        <select id="shop-stallId" name="stallId" value={stallId} onChange={(event) => setStallId(event.target.value)} disabled={!marketId || loadingStalls || Boolean(stallLoadError)} className={`${inputClass} appearance-none disabled:cursor-not-allowed disabled:opacity-50`} aria-invalid={Boolean(fieldErrors.stallId)} aria-describedby={fieldErrors.stallId ? "shop-stallId-error" : undefined}>
          <option value="" className="bg-[#F8F4E7]">{loadingStalls ? "Loading stalls…" : marketId ? "Choose a stall" : "Choose a market first"}</option>
          {stalls.map((stall) => (
            <option key={stall.id} value={stall.id} disabled={stall.taken} className="bg-[#F8F4E7]">
              {stall.zoneName ? `${stall.zoneName} · ` : ""}{stall.laneName} · Stall {stall.stallNo}{stall.side ? ` (${stall.side})` : ""}{stall.isMine ? " · Your current stall" : stall.taken ? " · Taken" : ""}
            </option>
          ))}
        </select>
        {fieldErrors.stallId ? <span id="shop-stallId-error" className="mt-1 block text-[10px] font-medium text-red-700">{fieldErrors.stallId}</span> : null}
        {stallLoadError ? <span role="alert" className="mt-1 block text-[10px] font-medium text-red-700">{stallLoadError}</span> : null}
        {!loadingStalls && marketId && stalls.length === 0 && !stallLoadError ? <span className="mt-1 block text-[10px] text-[#4E342E]/60">No stalls are listed for this market yet.</span> : null}
      </label>

      {field("phone", "Owner contact number", { type: "tel", autoComplete: "tel", maxLength: 20, placeholder: "+91 98765 43210", required: true })}
      <div className="sm:col-span-2">{field("address", "Shop address or landmark", { autoComplete: "street-address", maxLength: 240, placeholder: "Shop number, nearby landmark, and directions", required: true })}</div>

      <fieldset className="min-w-0 sm:col-span-2" aria-describedby={fieldErrors.categoryIds ? "shop-categoryIds-error" : undefined}>
        <legend className="text-xs font-semibold text-[#4E342E]/90">Business categories <span className="font-normal text-[#4E342E]/60">(choose up to {MAX_CATEGORIES})</span></legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {categories.map((category) => {
            const checked = categoryIds.includes(category.id);
            return (
              <label key={category.id} className={`flex min-h-9 items-center gap-2.5 rounded-xl border px-2.5 text-[11px] transition ${checked ? "border-[#CC5500] bg-[#CC5500]/12 text-[#4E342E]" : "border-[#4E342E]/25 bg-[#F8F4E7]/65 text-[#4E342E]/70"}`}>
                <input type="checkbox" name="categoryIds" value={category.id} checked={checked} onChange={() => toggleCategory(category.id)} disabled={busy || (categoryIds.length >= MAX_CATEGORIES && !checked)} className="size-4 accent-[#CC5500]" />
                {category.name}
              </label>
            );
          })}
        </div>
        {fieldErrors.categoryIds ? <span id="shop-categoryIds-error" className="mt-1 block text-[10px] font-medium text-red-700">{fieldErrors.categoryIds}</span> : null}
        {categories.length === 0 ? <span className="mt-1 block text-[10px] text-[#4E342E]/60">No categories are configured yet.</span> : null}
      </fieldset>

      <label className="block text-xs font-semibold text-[#4E342E]/90 sm:col-span-2" htmlFor="shop-photo">
        Logo or shop photo
        <span className="mt-1.5 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#4E342E]/30 bg-[#F8F4E7]/70 px-3 text-xs text-[#4E342E]/55 transition hover:border-[#CC5500]">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#CC5500]/10 text-lg text-[#CC5500]" aria-hidden="true">＋</span>
          <span className="min-w-0 flex-1 truncate">{photo?.name || "Choose JPG, PNG, or WebP"}</span>
          <span className="text-[10px] text-[#CC5500]">Max 2 MB</span>
          <input id="shop-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choosePhoto} aria-invalid={Boolean(fieldErrors.photo)} aria-describedby={fieldErrors.photo ? "shop-photo-error" : undefined} />
        </span>
        {fieldErrors.photo ? <span id="shop-photo-error" className="mt-1 block text-[10px] font-medium text-red-700">{fieldErrors.photo}</span> : null}
        {preview ? <Image src={preview} alt="Selected shop photo preview" width={96} height={80} unoptimized className="mt-3 h-20 w-24 rounded-xl border border-[#CC5500]/40 object-cover" /> : null}
      </label>

      {error ? <p role="alert" className="mb-0 rounded-xl border border-red-700/25 bg-red-700/10 p-3 text-xs text-red-800 sm:col-span-2">{error}</p> : null}
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="mb-0 max-w-sm text-[10px] leading-relaxed text-[#4E342E]/65">Your market, stall, categories, and contact details help workers find and recognize your shop.</p>
        <button type="submit" disabled={busy || loadingStalls} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#CC5500] px-5 text-sm font-bold text-[#F8F4E7] shadow-[0_8px_25px_#CC550033] transition hover:bg-[#b84d00] disabled:cursor-wait disabled:opacity-60">
          {busy ? "Saving shop…" : "Save shop details"}
          {!busy ? <span aria-hidden="true">→</span> : null}
        </button>
      </div>
    </form>
  );
}
