import Image from "next/image";
import Link from "next/link";

export default function MarketShopCard({ marketSlug, shop }) {
  return (
    <li className="min-w-0">
      <Link
        href={`/markets/${marketSlug}/shops/${shop.id}`}
        className="group grid min-h-[132px] min-w-0 grid-cols-[104px_minmax(0,1fr)] overflow-hidden rounded-[20px] border border-[rgba(235,224,220,.2)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] text-[#f3eff0] no-underline shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_12px_30px_rgba(0,0,0,.14)] transition-colors hover:border-[rgba(212,255,25,.55)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ff19] motion-reduce:transition-none sm:grid-cols-[136px_minmax(0,1fr)]"
      >
        <div className="relative min-h-full overflow-hidden bg-[#202329]">
          {shop.imageUrl ? (
            <Image src={shop.imageUrl} alt={`${shop.shopName} storefront`} width={480} height={360} unoptimized sizes="(min-width: 640px) 136px, 104px" className="absolute inset-0 size-full object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none" />
          ) : (
            <div role="img" aria-label="No shop photo available" className="grid size-full min-h-[132px] place-items-center text-[#bdb0b1]">
              <svg className="size-9" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="6" y="9" width="36" height="30" rx="4" stroke="currentColor" strokeWidth="2"/><circle cx="17" cy="19" r="3" stroke="currentColor" strokeWidth="2"/><path d="M9 34l10-10 6 6 5-5 9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col justify-center p-4 sm:p-5">
          <h3 className="mb-0 break-words text-[clamp(18px,2.5vw,22px)] font-bold leading-tight tracking-[-.03em]">{shop.shopName}</h3>
          <p className="mb-1 mt-2 text-[11px] font-bold uppercase tracking-[.12em] text-[#d0c4c5]">Sells</p>
          {shop.categories.length ? (
            <ul aria-label={`${shop.shopName} categories`} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {shop.categories.map((category) => <li key={category} className="rounded-full border border-[#72a9ff]/60 bg-[#24477f]/70 px-2.5 py-1 text-[11px] font-bold text-[#f1f5ff]">{category}</li>)}
            </ul>
          ) : <p className="mb-0 text-xs text-[#d0c4c5]">Categories not listed</p>}
          <span className="mt-2 text-xs font-bold text-[#d4ff19] group-hover:text-[#e3ff62]">View shop <span aria-hidden="true">→</span></span>
        </div>
      </Link>
    </li>
  );
}
