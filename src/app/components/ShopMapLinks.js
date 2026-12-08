import { googleMapsDirectionsUrl, googleMapsViewUrl } from "@/app/lib/maps";

const primary = "inline-flex h-11 items-center gap-2 rounded-xl bg-[#B99D73] px-5 text-sm font-bold text-[#090907] no-underline hover:bg-[#cfb894]";
const secondary = "inline-flex h-11 items-center gap-2 rounded-xl border border-[#B99D73]/60 px-4 text-sm font-bold text-[#B99D73] no-underline hover:bg-[#B99D73]/10";
const marketPrimary = "inline-flex min-h-12 items-center gap-2 rounded-[13px] bg-[#d4ff19] px-5 text-sm font-bold text-[#14170b] no-underline transition-colors hover:bg-[#e3ff62] motion-reduce:transition-none";
const marketSecondary = "inline-flex min-h-12 items-center gap-2 rounded-[13px] border border-[rgba(235,224,220,.3)] bg-[rgba(18,16,18,.3)] px-4 text-sm font-bold text-[#f3eff0] no-underline transition-colors hover:bg-white/[.09] motion-reduce:transition-none";

/** Navigate (directions) and View on map (see the surroundings) for one shop. Both open Google Maps in a new tab. */
export default function ShopMapLinks({ shopName, latitude, longitude, appearance = "default" }) {
  const navigateUrl = googleMapsDirectionsUrl(latitude, longitude);
  const viewUrl = googleMapsViewUrl(latitude, longitude);
  if (!navigateUrl || !viewUrl) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={navigateUrl} target="_blank" rel="noopener noreferrer" className={appearance === "para-market" ? marketPrimary : primary}>
        Navigate <span aria-hidden="true">↗</span>
        <span className="sr-only"> to {shopName} in Google Maps (opens in a new tab)</span>
      </a>
      <a href={viewUrl} target="_blank" rel="noopener noreferrer" className={appearance === "para-market" ? marketSecondary : secondary}>
        View on map <span aria-hidden="true">↗</span>
        <span className="sr-only"> for {shopName} in Google Maps (opens in a new tab)</span>
      </a>
    </div>
  );
}
