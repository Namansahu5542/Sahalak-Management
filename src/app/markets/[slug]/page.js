import Link from "next/link";
import { Suspense } from "react";
import { getCategories, getMarketBySlug, listMarketShops } from "@/app/lib/markets";
import ShopMapLinks from "@/app/components/ShopMapLinks";
import ShopNavigateTracker from "@/app/components/ShopNavigateTracker";
import ShopGallery from "./ShopGallery";
import CustomerShopReviews from "./CustomerShopReviews";
import { auth } from "@/app/lib/auth/auth";

const PAGE_SIZE = 24;

export const metadata = { title: "Shops in the market | Sahalak" };

export default function MarketPage({ params, searchParams }) {
  return (
    <main className="para-market-page min-h-svh bg-[#090a0e] text-[#f3eff0]">
      <style>{`.para-market-page{background-image:radial-gradient(ellipse at 12% 18%,rgba(91,59,43,.3),transparent 38%),radial-gradient(ellipse at 92% 82%,rgba(12,30,60,.4),transparent 38%);font-family:"DM Sans",system-ui,sans-serif}.para-market-page :is(h1,h2){font-family:Manrope,"DM Sans",system-ui,sans-serif}.para-market-page :where(a,button,input,select):focus-visible{outline:3px solid #d4ff19;outline-offset:3px}`}</style>
      <header className="border-b border-[rgba(235,224,220,.12)] bg-[rgba(5,6,9,.72)]">
        <div className="mx-auto flex min-h-[68px] max-w-[1210px] items-center justify-between gap-4 px-4 min-[600px]:px-8 min-[900px]:px-10">
          <Link href="/" className="inline-flex items-center gap-2.5 text-[21px] font-extrabold tracking-[-.035em] text-[#f3eff0] no-underline">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-[11px] bg-[#d4ff19] text-xl leading-none text-[#17190b]">s</span>
            Sahalak
          </Link>
          <Link href="/choose-role/login" aria-hidden="true" tabIndex={-1} className="hidden">Sign in</Link>
        </div>
      </header>
      <div className="mx-auto w-full max-w-[1210px] px-4 pb-8 pt-8 min-[600px]:px-8 min-[600px]:pt-11 min-[900px]:px-10 min-[900px]:pt-[54px]">
        <Suspense fallback={<p className="text-sm text-[#d0c4c5]" aria-busy="true">Loading shops…</p>}>
          <MarketContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
      <footer className="mx-auto flex w-full max-w-[1210px] flex-wrap justify-between gap-x-[18px] gap-y-2 border-t border-white/10 px-4 py-[18px] pb-7 text-xs text-[#d0c4c5] min-[600px]:px-8 min-[900px]:px-10">
        <strong className="font-[Manrope,system-ui,sans-serif] text-[#e4dedf]">Sahalak</strong>
        <span>Local markets, made easier.</span>
      </footer>
    </main>
  );
}

async function MarketContent({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const session = await auth();
  const canReview = session?.user?.role === "user";

  const market = await getMarketBySlug(slug); // active markets only: draft and archived ones are not public
  if (!market) {
    // The same message for an unknown link and a market that is not live yet, so nothing is revealed about drafts.
    return (
      <div className="rounded-[22px] border border-[rgba(235,224,220,.2)] bg-[linear-gradient(135deg,rgba(99,71,56,.45),rgba(30,31,39,.7))] p-6 sm:p-8">
        <h1 className="mb-2 text-3xl font-extrabold tracking-[-.05em]">This market is not available yet</h1>
        <p className="mb-6 text-sm text-[#d0c4c5]">It may not be open to customers yet, or the link may be wrong.</p>
        <Link href="/" className="text-sm font-semibold text-[#d4ff19]">Back to home</Link>
      </div>
    );
  }

  const q = typeof query?.q === "string" ? query.q.trim().slice(0, 80) : "";
  const categorySlug = typeof query?.category === "string" && /^[a-z0-9-]{1,60}$/.test(query.category) ? query.category : "";
  const page = Math.max(1, Number.parseInt(query?.page, 10) || 1);

  const [categories, rows] = await Promise.all([
    getCategories(),
    listMarketShops({ marketId: market.id, q: q || null, categorySlug: categorySlug || null, customerId: canReview ? session.user.id : null, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE }),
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
      <p className="mb-0 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-[#dfd2d1] before:size-[7px] before:rounded-full before:bg-[#d4ff19] before:content-['']">{market.areaName}, {market.city}</p>
      <h1 className="mb-0 mt-2 max-w-4xl break-words text-[clamp(44px,8vw,90px)] font-extrabold leading-[1.05] tracking-[-.055em]">{market.name}<span className="text-[#d4ff19]">.</span></h1>

      <form method="get" className="mb-0 mt-7 grid gap-3 min-[600px]:grid-cols-[minmax(0,1fr)_minmax(180px,280px)_auto] min-[600px]:items-end min-[600px]:gap-[14px]" role="search">
        <div className="min-w-0">
          <label className="mb-1.5 block text-xs font-bold text-[#e1d7d8]" htmlFor="market-q">Shop name</label>
          <input id="market-q" name="q" type="search" autoComplete="off" defaultValue={q} maxLength={80} placeholder="Search by shop name" className="min-h-[52px] w-full min-w-0 rounded-[13px] border border-[rgba(235,224,220,.27)] bg-[rgba(10,10,12,.54)] px-[15px] py-3 text-sm text-[#f3eff0] placeholder:text-[#bdb0b1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]" />
        </div>
        <div className="min-w-0">
          <label className="mb-1.5 block text-xs font-bold text-[#e1d7d8]" htmlFor="market-category">Category</label>
          <select id="market-category" name="category" defaultValue={categorySlug} className="min-h-[52px] w-full min-w-0 cursor-pointer appearance-none rounded-[13px] border border-[rgba(235,224,220,.27)] bg-[rgba(10,10,12,.54)] px-[15px] py-3 text-sm text-[#f3eff0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19]">
          <option value="" className="bg-[#211d20]">All categories</option>
          {categories.map((category) => <option key={category.id} value={category.slug} className="bg-[#090907]">{category.name}</option>)}
          </select>
        </div>
        <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-[13px] bg-[#d4ff19] px-6 text-sm font-bold text-[#14170b] transition-colors hover:bg-[#e3ff62] motion-reduce:transition-none">Search</button>
      </form>

      <section aria-labelledby="shops-title">
      <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 id="shops-title" className="mb-0 text-lg font-bold tracking-[-.025em]">Shops in this market</h2>
        <span className="text-[13px] text-[#d0c4c5]" aria-live="polite">{shops.length} {shops.length === 1 ? "shop" : "shops"}</span>
      </div>

      {shops.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[#72a9ff]/70 bg-[rgba(25,24,29,.55)] px-5 py-[34px] text-center">
          <h3 className="mb-0 text-xl font-bold">{q || categorySlug ? "No matching shops" : "No shops in this market yet"}</h3>
          <p className="mb-0 mt-2 text-sm text-[#d0c4c5]">{q || categorySlug ? "Try a different shop name or category." : "Approved shops will appear here when available."}</p>
          {(q || categorySlug) && <Link href={`/markets/${market.slug}`} className="mt-[18px] inline-flex min-h-11 items-center rounded-[13px] border border-white/25 bg-[rgba(18,16,18,.3)] px-4 text-sm font-bold text-[#f3eff0] no-underline hover:bg-white/[.09]">Clear search</Link>}
        </div>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {shops.map((shop) => (
            <li key={shop.id} className="grid min-w-0 overflow-hidden rounded-[22px] border border-[rgba(235,224,220,.2)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.16)] min-[900px]:grid-cols-[minmax(260px,38%)_minmax(0,1fr)]">
              <ShopGallery shopName={shop.shopName} storefrontImageUrl={shop.imageUrl} media={shop.media} className="flex min-h-[180px] min-w-0 flex-col min-[900px]:h-full" />
              <div className="min-w-0 p-[22px] min-[600px]:p-6 min-[900px]:p-[30px]">
                <h2 className="mb-0 break-words text-[clamp(20px,3vw,24px)] font-bold leading-[1.3] tracking-[-.03em]">{shop.shopName}</h2>
                {shop.categories.length ? <ul aria-label="Shop categories" className="mb-0 mt-[11px] flex list-none flex-wrap gap-[7px] p-0">{shop.categories.map((category) => <li key={category} className="rounded-full border border-[#72a9ff]/60 bg-[#24477f]/70 px-[10px] py-1 text-xs font-bold text-[#f1f5ff]">{category}</li>)}</ul> : null}
                <p className="mb-0 mt-4 break-words text-sm text-[#f0e7e7]">{shop.address}</p>
                {shop.roadName ? <p className="mb-0 mt-1.5 break-words text-sm text-[#d0c4c5]">Road: {shop.roadName}</p> : null}
                <div className="mt-5">
                  <ShopNavigateTracker shopId={shop.id}><ShopMapLinks appearance="para-market" shopName={shop.shopName} latitude={shop.latitude} longitude={shop.longitude} /></ShopNavigateTracker>
                </div>
                <CustomerShopReviews shopId={shop.id} canReview={canReview} isSignedIn={Boolean(session?.user)} callbackUrl={`/markets/${market.slug}`} reviewCount={shop.reviewCount} averageRating={shop.averageRating} hasReviewed={shop.hasReviewed} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mb-0 mt-4 max-w-[800px] text-[13px] text-[#d0c4c5]">Locations are given by shop owners and checked by Sahalak. Inside the market, use the road name and shop details to find the exact shop.</p>

      {page > 1 || hasNext ? (
        <div className="mt-6 flex items-center justify-between text-xs">
          {page > 1 ? <Link href={pageHref(page - 1)} className="rounded-lg px-3 py-2 text-[#d4ff19] hover:bg-white/[.06]">← Previous</Link> : <span />}
          {hasNext ? <Link href={pageHref(page + 1)} className="rounded-lg px-3 py-2 text-[#d4ff19] hover:bg-white/[.06]">Next →</Link> : <span />}
        </div>
      ) : null}
      </section>
    </div>
  );
}
