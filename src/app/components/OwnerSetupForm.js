"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { googleMapsViewUrl } from "@/app/lib/maps";
import {
  fieldErrorsFromIssues,
  MAX_CATEGORIES,
  MAX_GPS_ACCURACY_M,
  parseCoordinates,
  shopEditSchema,
  shopFormToObject,
  shopSetupSchema,
} from "@/app/lib/validation/shop";

const inputClass = "mt-1.5 h-12 w-full rounded-xl border border-[#6C5636] bg-[#090907]/90 px-3.5 text-sm text-[#F5F3EF] outline-none placeholder:text-[#F5F3EF]/30 transition focus:border-[#B99D73] focus:ring-2 focus:ring-[#B99D73]/20";
const labelClass = "block min-w-0 text-xs font-semibold text-[#F5F3EF]/85";
const errorClass = "mt-1 block text-[11px] font-medium text-[#ffb2a8]";

// Instructions are plain data so the text can contain apostrophes and quotes safely.
const LOCATION_INTRO = {
  en: "Customers use this to find your shop, so please be exact.",
  hi: "ग्राहक इसी से आपकी दुकान ढूंढेंगे, इसलिए सही लोकेशन डालें।",
};
const GPS_STEPS = [
  { en: "Stand right in front of your shop.", hi: "अपनी दुकान के ठीक सामने खड़े हों।" },
  { en: "Tap \"Use my current location\" and allow location access.", hi: "\"मेरी मौजूदा लोकेशन\" दबाएं और अनुमति दें।" },
  { en: `Wait a few seconds. The accuracy must be ${MAX_GPS_ACCURACY_M} m or better.`, hi: `कुछ सेकंड रुकें। सटीकता ${MAX_GPS_ACCURACY_M} मीटर या बेहतर होनी चाहिए।` },
];
const PASTE_STEPS = [
  { en: "Open Google Maps and zoom in on your shop.", hi: "Google Maps खोलें और अपनी दुकान पर ज़ूम करें।" },
  { en: "Press and hold on your shop until a red pin appears.", hi: "दुकान की जगह पर देर तक दबाएं, लाल पिन दिखेगा।" },
  { en: "Tap the numbers at the top (like 26.84670, 80.94620) to copy them.", hi: "ऊपर के नंबर (जैसे 26.84670, 80.94620) दबाकर कॉपी करें।" },
  { en: "Paste them in the box below.", hi: "नीचे के बॉक्स में पेस्ट करें।" },
];
const PHOTO_TEXT = {
  public: {
    label: "Shop front photo (shown to customers)",
    en: "A clear photo of your shop front. The shop board and entrance must be visible. You do not need to be in it.",
    hi: "दुकान के सामने की साफ़ फोटो। दुकान का बोर्ड और प्रवेश दिखना चाहिए। इसमें आपका होना ज़रूरी नहीं है।",
  },
  private: {
    label: "Photo of you at your shop (private)",
    en: "The shop front with you, the owner, standing in front. Only the Sahalak admin can see this photo, to confirm the shop exists. It is never shown to customers.",
    hi: "दुकान के सामने खड़े होकर आपकी (मालिक की) फोटो। इसे केवल Sahalak एडमिन देखेगा, यह जांचने के लिए कि दुकान सच में है। यह ग्राहकों को कभी नहीं दिखेगी।",
  },
};

function StepList({ steps }) {
  return (
    <ol className="m-0 grid list-decimal gap-2 pl-5 text-xs text-[#F5F3EF]/80">
      {steps.map((step) => (
        <li key={step.en}>
          {step.en}
          <span lang="hi" className="block text-[#F5F3EF]/50">{step.hi}</span>
        </li>
      ))}
    </ol>
  );
}

function PhotoField({ id, name, text, error, optional = false }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function choose(event) {
    const chosen = event.target.files?.[0] || null;
    setFile(chosen);
    setPreview(chosen ? URL.createObjectURL(chosen) : "");
  }

  return (
    <label className={labelClass} htmlFor={id}>
      {text.label}
      <span className="mt-1 block text-[11px] font-normal leading-relaxed text-[#F5F3EF]/55">
        {text.en}
        <span lang="hi" className="block text-[#F5F3EF]/45">{text.hi}</span>
      </span>
      <span className="mt-2 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#6C5636] bg-[#090907]/90 px-3.5 text-sm text-[#F5F3EF]/55 transition hover:border-[#B99D73]">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#6C5636]/35 text-lg text-[#B99D73]" aria-hidden="true">＋</span>
        <span className="min-w-0 flex-1 truncate">{file?.name || (optional ? "Keep current photo (or choose a new one)" : "Choose JPG, PNG, or WebP")}</span>
        <span className="text-[10px] text-[#B99D73]">Max 2 MB</span>
        <input id={id} name={name} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choose} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
      </span>
      {error ? <span id={`${id}-error`} className={errorClass}>{error}</span> : null}
      {preview ? <Image src={preview} alt="Selected photo preview" width={96} height={80} unoptimized className="mt-3 h-20 w-24 rounded-xl border border-[#B99D73]/40 object-cover" /> : null}
    </label>
  );
}

export default function OwnerSetupForm({ markets, categories, initialShop = null }) {
  const router = useRouter();
  const isEdit = Boolean(initialShop);
  const [categoryIds, setCategoryIds] = useState(initialShop?.categoryIds ?? []);
  const [location, setLocation] = useState(
    initialShop?.lat != null && initialShop?.lng != null ? `${Number(initialShop.lat).toFixed(6)}, ${Number(initialShop.lng).toFixed(6)}` : "",
  );
  const [locationSource, setLocationSource] = useState("pasted");
  const [locationAccuracy, setLocationAccuracy] = useState("");
  const [locating, setLocating] = useState(false);
  const [gpsMessage, setGpsMessage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const point = parseCoordinates(location);
  const checkUrl = point ? googleMapsViewUrl(point.lat, point.lng) : null;



  function toggleCategory(categoryId) {
    setCategoryIds((selected) => selected.includes(categoryId)
      ? selected.filter((id) => id !== categoryId)
      : selected.length < MAX_CATEGORIES ? [...selected, categoryId] : selected);
  }

  // Typing or pasting always counts as "pasted", even after a GPS reading.
  function editLocation(event) {
    setLocation(event.target.value);
    setLocationSource("pasted");
    setLocationAccuracy("");
    setGpsMessage(null);
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      setGpsMessage({ tone: "warn", text: "This browser cannot share your location. Paste the coordinates from Google Maps instead." });
      return;
    }
    setLocating(true);
    setGpsMessage(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const accuracy = Math.round(coords.accuracy);
        if (accuracy > MAX_GPS_ACCURACY_M) {
          setGpsMessage({ tone: "warn", text: `Your phone location is only accurate to about ${accuracy} m. Move outdoors, wait a few seconds and try again, or paste coordinates from Google Maps.` });
          return;
        }
        setLocation(`${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`);
        setLocationSource("gps");
        setLocationAccuracy(String(accuracy));
        setGpsMessage({ tone: "ok", text: `Location captured (accurate to about ${accuracy} m). Please check it on the map.` });
      },
      (positionError) => {
        setLocating(false);
        setGpsMessage({
          tone: "warn",
          text: positionError.code === 1
            ? "Location access was blocked. Allow it in your browser settings, or paste coordinates from Google Maps."
            : "Could not get your location. Try again outdoors, or paste coordinates from Google Maps.",
        });
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    const parsed = (isEdit ? shopEditSchema : shopSetupSchema).safeParse(shopFormToObject(formData));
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
      router.replace(result.sentForReview === false ? "/owner/dashboard?shop=updated" : "/owner/dashboard?shop=setup-complete");
      router.refresh();
    } catch (requestError) {
      setError(requestError.message || "Could not save your shop details. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const field = (key, label, props = {}) => (
    <label className="block min-w-0 text-xs font-semibold text-[#F5F3EF]/85" htmlFor={`shop-${key}`}>
      {label}
      <input id={`shop-${key}`} name={key} className={inputClass} aria-invalid={Boolean(fieldErrors[key])} aria-describedby={fieldErrors[key] ? `shop-${key}-error` : undefined} {...props} />
      {fieldErrors[key] ? <span id={`shop-${key}-error`} className={errorClass}>{fieldErrors[key]}</span> : null}
    </label>
  );

  return (
    <form onSubmit={submit} className="relative isolate grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 overflow-hidden rounded-[28px] border border-transparent bg-transparent p-4 text-white shadow-none sm:grid-cols-2 sm:gap-y-6 sm:p-6 lg:p-7" noValidate>
      <div className="relative flex min-w-0 items-center gap-4 overflow-hidden rounded-2xl border border-transparent bg-transparent p-4 shadow-none sm:col-span-2 sm:p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/60 bg-[#F000D8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_5px_14px_rgba(0,0,0,0.24)]" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-[1.7]">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
        </span>
        <div className="min-w-0">
          <h2 className="mb-1 text-lg font-bold tracking-tight text-white sm:text-xl">Shop details</h2>
          <p className="mb-0 text-sm leading-5 text-white/75">Add the details customers need to find your business</p>
        </div>
        <span aria-hidden="true" className="absolute -right-4 -top-8 size-28 rounded-full border border-white/10" />
      </div>
      <div className="sm:col-span-2">{field("shopName", "Business or shop name", { autoComplete: "organization", maxLength: 100, placeholder: "e.g. Naman Garments", required: true, defaultValue: initialShop?.shopName ?? "" })}</div>

      <label className={labelClass} htmlFor="shop-marketId">
        Market
        <select id="shop-marketId" name="marketId" defaultValue={initialShop?.marketId ?? ""} className={`${inputClass} appearance-none`} aria-invalid={Boolean(fieldErrors.marketId)} aria-describedby={fieldErrors.marketId ? "shop-marketId-error" : undefined}>
          <option value="">Choose a market</option>
          {markets.map((market) => <option key={market.id} value={market.id}>{market.name} · {market.areaName}, {market.city}</option>)}
        </select>
        {fieldErrors.marketId ? <span id="shop-marketId-error" className={errorClass}>{fieldErrors.marketId}</span> : null}
        {markets.length === 0 ? <span className="mt-1.5 block text-xs text-white/65">No markets are available yet.</span> : null}
      </label>

      {field("phone", "Owner contact number", { type: "tel", autoComplete: "tel", maxLength: 20, placeholder: "+91 98765 43210", required: true, defaultValue: initialShop?.phone ?? "" })}
      <div className="sm:col-span-2">{field("address", "Shop address or landmark", { autoComplete: "street-address", maxLength: 240, placeholder: "Shop number, nearby landmark, and directions", required: true, defaultValue: initialShop?.address ?? "" })}</div>
      <div className="sm:col-span-2">{field("roadName", "Road or gali name (optional)", { maxLength: 120, placeholder: "e.g. Station Road", defaultValue: initialShop?.roadName ?? "" })}</div>

      <fieldset className="min-w-0 rounded-2xl border border-white/20 bg-transparent p-4 shadow-none backdrop-blur-none sm:col-span-2 sm:p-6">
        <legend className="px-2 text-sm font-bold text-[#F000D8]">Shop location</legend>
        <p className="mb-4 mt-0 text-sm leading-6 text-white/80">
          {LOCATION_INTRO.en}
          <span lang="hi" className="mt-1 block text-white/65">{LOCATION_INTRO.hi}</span>
        </p>

        <div className="mb-5 grid min-w-0 gap-4 lg:grid-cols-2">
          <div className="glass-panel min-w-0 rounded-xl p-4 transition-colors hover:bg-transparent">
            <p className="mb-2 mt-0 text-sm font-bold text-white">Option 1: Use my current location</p>
            <StepList steps={GPS_STEPS} />
          </div>
          <div className="glass-panel min-w-0 rounded-xl p-4 transition-colors hover:bg-transparent">
            <p className="mb-2 mt-0 text-sm font-bold text-white">Option 2: Paste from Google Maps</p>
            <StepList steps={PASTE_STEPS} />
          </div>
        </div>

        <label className={labelClass} htmlFor="shop-location">
          Coordinates (latitude, longitude)
          <input id="shop-location" name="location" value={location} onChange={editLocation} inputMode="decimal" autoComplete="off" placeholder="26.84670, 80.94620" className={inputClass} aria-invalid={Boolean(fieldErrors.location)} aria-describedby={fieldErrors.location ? "shop-location-error" : "shop-location-help"} />
        </label>
        <input type="hidden" name="locationSource" value={locationSource} />
        <input type="hidden" name="locationAccuracy" value={locationAccuracy} />

        <div className="mt-4 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <button type="button" onClick={useMyLocation} disabled={locating || busy} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#F000D8]/60 bg-[#F000D8] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.7)] transition-[transform,box-shadow,background-color] hover:bg-[#C900B4] active:scale-[.99] hover:shadow-[0_10px_20px_rgba(0,0,0,0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-wait disabled:opacity-60 sm:w-auto">
            {locating ? "Finding your location…" : "Use my current location"}
          </button>
          {checkUrl ? <a href={checkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-white underline decoration-[#F000D8]/70 underline-offset-4 transition-colors hover:bg-white/[.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F000D8] sm:justify-start">Check on map ↗</a> : null}
        </div>

        {fieldErrors.location ? <span id="shop-location-error" role="alert" className={errorClass}>{fieldErrors.location}</span> : null}
        {gpsMessage ? <span role="status" className={`mt-2 block text-xs font-medium ${gpsMessage.tone === "ok" ? "text-[#F000D8]" : "text-white"}`}>{gpsMessage.text}</span> : null}
        <span id="shop-location-help" className="mt-2 block text-xs leading-5 text-white/60">This location will be visible to customers once your shop is approved. Use the pin of your shop, not your home.</span>
      </fieldset>

      <fieldset className="min-w-0 sm:col-span-2" aria-describedby={fieldErrors.categoryIds ? "shop-categoryIds-error" : undefined}>
        <legend className="text-sm font-semibold text-white">Business categories <span className="font-normal text-white/60">(choose up to {MAX_CATEGORIES})</span></legend>
        <div className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const checked = categoryIds.includes(category.id);
            return (
              <label key={category.id} className={`flex min-h-12 min-w-0 cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-sm shadow-[0_6px_16px_rgba(0,0,0,0.14),inset_0_1px_0_rgba(255,255,255,0.12)] transition-[transform,background-color,border-color,box-shadow] hover:-translate-y-0.5 focus-within:ring-2 focus-within:ring-[#F000D8]/60 ${checked ? "border-[#F000D8] bg-[#F000D8] font-semibold text-white shadow-[0_10px_20px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.7)]" : "border-white/30 bg-transparent text-white hover:border-[#F000D8]/60 hover:bg-transparent"}`}>
                <input type="checkbox" name="categoryIds" value={category.id} checked={checked} onChange={() => toggleCategory(category.id)} disabled={busy || (categoryIds.length >= MAX_CATEGORIES && !checked)} className="size-4 shrink-0 accent-[#F000D8]" />
                {category.name}
              </label>
            );
          })}
        </div>
        {fieldErrors.categoryIds ? <span id="shop-categoryIds-error" className={errorClass}>{fieldErrors.categoryIds}</span> : null}
        {categories.length === 0 ? <span className="mt-1.5 block text-xs text-white/60">No categories are configured yet.</span> : null}
      </fieldset>

      <div className="min-w-0"><PhotoField id="shop-photo" name="photo" text={PHOTO_TEXT.public} error={fieldErrors.photo} optional={isEdit} /></div>
      <div className="min-w-0"><PhotoField id="shop-ownerPhoto" name="ownerPhoto" text={PHOTO_TEXT.private} error={fieldErrors.ownerPhoto} optional={isEdit} /></div>

      {error ? <p role="alert" className="mb-0 rounded-xl border border-[#F000D8]/60 bg-transparent p-3.5 text-sm font-medium text-white shadow-[0_8px_20px_rgba(0,0,0,0.2)] sm:col-span-2">{error}</p> : null}
      <div className="flex min-w-0 flex-col gap-4 border-t border-[#F000D8]/35 pt-5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="mb-0 max-w-xl text-sm leading-5 text-white/70">{isEdit
            ? "Changing your market, shop location or categories sends the shop for a new admin check. Other changes are saved right away."
            : "Your shop is checked by an admin before it appears to customers."}</p>
        <button type="submit" disabled={busy || locating} className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-white/40 bg-[#F000D8] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_22px_rgba(0,0,0,0.24),inset_0_1px_0_rgba(255,255,255,0.75)] transition-[transform,box-shadow,background-color] hover:bg-[#C900B4] active:scale-[.99] hover:shadow-[0_14px_28px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-wait disabled:opacity-60 sm:w-auto">
          {busy ? "Saving shop…" : "Save shop details"}
          {!busy ? <span aria-hidden="true">→</span> : null}
        </button>
      </div>
    </form>
  );
}


