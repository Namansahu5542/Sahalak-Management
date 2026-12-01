import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getCategories, getMarketBySlug, listMarketShops } from "@/app/lib/markets";
import { googleMapsDirectionsUrl } from "@/app/lib/maps";

const PAGE_SIZE = 24;

export const metadata = { title: "Shops in the market | Sahalak" };

export default function MarketPage({ params, searchParams }) {
  return (
    <main className="min-h-svh bg-[#090907] text-[#F5F3EF]">
      <header className="border-b border-[#6C5636]/50">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between px-4 sm:px-7">
          <Link href="/" className="text-lg font-extrabold tracking-[-.05em] text-[#F5F3EF] no-underline">Sahalak</Link>
          <Link href="/choose-role/login" className="text-xs font-semibold text-[#B99D73] no-underline">Sign in</Link>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-7 sm:py-10">
        <Suspense fallback={<p className="text-sm text-[#F5F3EF]/55" aria-busy="true">Loading shops…</p>}>
          <MarketContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function MarketContent({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;

  const market = await getMarketBySlug(slug); // active markets only: draft and archived ones are not public
  if (!market) {
    // The same message for an unknown link and a market that is not live yet, so nothing is revealed about drafts.
    return (
      <div>
        <h1 className="mb-2 text-3xl font-extrabold tracking-[-.05em]">This market is not available yet</h1>
        <p className="mb-6 text-sm text-[#F5F3EF]/60">It may not be open to customers yet, or the link may be wrong.</p>
        <Link href="/" className="text-sm font-semibold text-[#B99D73]">Back to home</Link>
      </div>
    );
  }

  const q = typeof query?.q === "string" ? query.q.trim().slice(0, 80) : "";
  const categorySlug = typeof query?.category === "string" && /^[a-z0-9-]{1,60}$/.test(query.category) ? query.category : "";
  const page = Math.max(1, Number.parseInt(query?.page, 10) || 1);

  const [categories, rows] = await Promise.all([
    getCategories(),
    listMarketShops({ marketId: market.id, q: q || null, categorySlug: categorySlug || null, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE }),
  ]);
  const hasNext = rows.length > PAGE_SIZE;
  const shops = rows.slice(0, PAGE_SIZE);
  const pageHref = (nextPage) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (categorySlug) search.set("category", categorySlug);
    if (nextPage > 1) search.set("page", String(nextPage));
    const text = search.toString();
    return `/markets/${market.slug}${text ? `?${text}` : ""}`;
  };

  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[.2em] text-[#B99D73]">{market.areaName}, {market.city}</p>
      <h1 className="mb-6 text-3xl font-extrabold tracking-[-.05em] sm:text-4xl">{market.name}</h1>

      <form method="get" className="mb-8 grid gap-3 sm:grid-cols-[1fr_14rem_auto]" role="search">
        <label className="sr-only" htmlFor="market-q">Search shops</label>
        <input id="market-q" name="q" defaultValue={q} maxLength={80} placeholder="Search by shop name" className="h-12 rounded-xl border border-[#6C5636] bg-[#090907]/90 px-3.5 text-sm text-[#F5F3EF] outline-none placeholder:text-[#F5F3EF]/30 focus:border-[#B99D73]" />
        <label className="sr-only" htmlFor="market-category">Category</label>
        <select id="market-category" name="category" defaultValue={categorySlug} className="h-12 appearance-none rounded-xl border border-[#6C5636] bg-[#090907]/90 px-3.5 text-sm text-[#F5F3EF] outline-none focus:border-[#B99D73]">
          <option value="" className="bg-[#090907]">All categories</option>
          {categories.map((category) => <option key={category.id} value={category.slug} className="bg-[#090907]">{category.name}</option>)}
        </select>
        <button type="submit" className="h-12 rounded-xl bg-[#B99D73] px-6 text-sm font-bold text-[#090907] hover:bg-[#cfb894]">Search</button>
      </form>

      {shops.length === 0 ? (
        <p className="rounded-2xl border border-[#6C5636]/60 p-6 text-sm text-[#F5F3EF]/60">
          {q || categorySlug ? "No shops match your search. Try a different name or category." : "No shops are listed in this market yet."}
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
          {shops.map((shop) => (
            <li key={shop.id} className="overflow-hidden rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10">
              {shop.imageUrl ? (
                <Image src={shop.imageUrl} alt={`Front of ${shop.shopName}`} width={640} height={400} unoptimized className="h-44 w-full object-cover" />
              ) : null}
              <div className="p-4">
                <h2 className="mb-1 text-lg font-bold tracking-[-.03em]">{shop.shopName}</h2>
                {shop.categories.length ? <p className="mb-2 text-xs text-[#B99D73]">{shop.categories.join(" · ")}</p> : null}
                <p className="mb-1 text-xs text-[#F5F3EF]/70">{shop.address}</p>
                {shop.roadName ? <p className="mb-3 text-xs text-[#F5F3EF]/50">Road: {shop.roadName}</p> : <span className="mb-3 block" />}
                <a href={googleMapsDirectionsUrl(shop.latitude, shop.longitude)} target="_blank" rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#B99D73] px-5 text-sm font-bold text-[#090907] no-underline hover:bg-[#cfb894]">
                  Navigate <span aria-hidden="true">↗</span>
                  <span className="sr-only"> to {shop.shopName} in Google Maps (opens in a new tab)</span>
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mb-0 mt-6 text-[11px] text-[#F5F3EF]/40">Locations are given by shop owners and checked by Sahalak. Inside the market, use the road name and shop details to find the exact shop.</p>

      {page > 1 || hasNext ? (
        <div className="mt-6 flex items-center justify-between text-xs">
          {page > 1 ? <Link href={pageHref(page - 1)} className="text-[#B99D73]">← Previous</Link> : <span />}
          {hasNext ? <Link href={pageHref(page + 1)} className="text-[#B99D73]">Next →</Link> : <span />}
        </div>
      ) : null}
    </div>
  );
}