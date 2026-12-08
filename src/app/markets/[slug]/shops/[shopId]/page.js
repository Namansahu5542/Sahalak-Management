import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { auth } from "@/app/lib/auth/auth";
import { getMarketBySlug, getPublicMarketShop } from "@/app/lib/markets";
import ShopMapLinks from "@/app/components/ShopMapLinks";
import ShopNavigateTracker from "@/app/components/ShopNavigateTracker";
import CustomerShopReviews from "../../CustomerShopReviews";
import ShopGallery from "../../ShopGallery";

export const metadata = { title: "Shop details | Sahalak" };

export default function MarketShopPage({ params }) {
  return (
    <main className="para-market-page min-h-svh bg-[#090a0e] text-[#f3eff0]">
      <style>{`.para-market-page{background-image:radial-gradient(ellipse at 12% 18%,rgba(91,59,43,.3),transparent 38%),radial-gradient(ellipse at 92% 82%,rgba(12,30,60,.4),transparent 38%);font-family:"DM Sans",system-ui,sans-serif}.para-market-page :is(h1,h2){font-family:Manrope,"DM Sans",system-ui,sans-serif}.para-market-page :where(a,button,input,select,textarea):focus-visible{outline:3px solid #d4ff19;outline-offset:3px}`}</style>
      <header className="border-b border-[rgba(235,224,220,.12)] bg-[rgba(5,6,9,.72)]">
        <div className="mx-auto flex min-h-[68px] max-w-[1210px] items-center px-4 min-[600px]:px-8 min-[900px]:px-10">
          <Link href="/" className="inline-flex items-center gap-2.5 text-[21px] font-extrabold tracking-[-.035em] text-[#f3eff0] no-underline">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-[11px] bg-[#d4ff19] text-xl leading-none text-[#17190b]">s</span>
            Sahalak
          </Link>
        </div>
      </header>
      <Suspense fallback={<div className="mx-auto min-h-[60svh] max-w-[1210px] px-4 py-12 text-sm text-[#d0c4c5] min-[600px]:px-8 min-[900px]:px-10" aria-busy="true">Loading shop…</div>}>
        <ShopDetail params={params} />
      </Suspense>
      <footer className="mx-auto flex w-full max-w-[1210px] flex-wrap justify-between gap-x-[18px] gap-y-2 border-t border-white/10 px-4 py-[18px] pb-7 text-xs text-[#d0c4c5] min-[600px]:px-8 min-[900px]:px-10">
        <strong className="font-[Manrope,system-ui,sans-serif] text-[#e4dedf]">Sahalak</strong>
        <span>Local markets, made easier.</span>
      </footer>
    </main>
  );
}

async function ShopDetail({ params }) {
  await connection();
  const { slug, shopId } = await params;
  const [market, session] = await Promise.all([getMarketBySlug(slug), auth()]);
  if (!market) notFound();

  const canReview = session?.user?.role === "user";
  const shop = await getPublicMarketShop({ marketId: market.id, shopId, customerId: canReview ? session.user.id : null });
  if (!shop) notFound();

  const isSignedIn = Boolean(session?.user);
  const detailCallback = `/markets/${market.slug}/shops/${shop.id}`;

  return (
    <div className="mx-auto w-full max-w-[1210px] px-4 pb-10 pt-8 min-[600px]:px-8 min-[600px]:pt-11 min-[900px]:px-10">
      <p className="mb-3 text-[11px] font-bold uppercase tracking-[.16em] text-[#dfd2d1]">{market.areaName}, {market.city}</p>
      <Link href={`/markets/${market.slug}`} className="inline-flex min-h-10 items-center rounded-lg pr-3 text-sm font-semibold text-[#d4ff19] no-underline hover:text-[#e3ff62]">← Back to {market.name}</Link>
      <div className="mt-4 overflow-hidden rounded-[22px] border border-[rgba(235,224,220,.2)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] shadow-[0_16px_40px_rgba(0,0,0,.16)]">
        <div className="grid min-w-0 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <ShopGallery shopName={shop.shopName} storefrontImageUrl={shop.imageUrl} media={shop.media} className="flex min-h-[250px] min-w-0 flex-col min-[900px]:min-h-[430px]" />
          <div className="min-w-0 p-[22px] min-[600px]:p-7 min-[900px]:p-9">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[.15em] text-[#d0c4c5]">Shop in {market.name}</p>
            <h1 className="mb-0 break-words text-[clamp(30px,5vw,52px)] font-extrabold leading-[1.08] tracking-[-.05em]">{shop.shopName}<span className="text-[#d4ff19]">.</span></h1>
            <h2 className="mb-2 mt-6 text-xs font-bold uppercase tracking-[.12em] text-[#d0c4c5]">What they sell</h2>
            {shop.categories.length ? <ul aria-label={`${shop.shopName} categories`} className="m-0 flex list-none flex-wrap gap-2 p-0">{shop.categories.map((category) => <li key={category} className="rounded-full border border-[#72a9ff]/60 bg-[#24477f]/70 px-3 py-1.5 text-xs font-bold text-[#f1f5ff]">{category}</li>)}</ul> : <p className="mb-0 text-sm text-[#d0c4c5]">Categories not listed.</p>}
            <div className="mt-6 border-t border-[rgba(235,224,220,.14)] pt-5">
              <h2 className="mb-2 text-sm font-bold">Address</h2>
              <p className="mb-0 break-words text-sm leading-relaxed text-[#f0e7e7]">{shop.address}</p>
              {shop.roadName ? <p className="mb-0 mt-2 break-words text-sm text-[#d0c4c5]">Road: {shop.roadName}</p> : null}
              <div className="mt-5"><ShopNavigateTracker shopId={shop.id}><ShopMapLinks appearance="para-market" shopName={shop.shopName} latitude={shop.latitude} longitude={shop.longitude} /></ShopNavigateTracker></div>
            </div>
          </div>
        </div>
        <div className="border-t border-[rgba(235,224,220,.14)] px-[22px] py-5 min-[600px]:px-7 min-[900px]:px-9">
          <CustomerShopReviews shopId={shop.id} canReview={canReview} isSignedIn={isSignedIn} callbackUrl={detailCallback} reviewCount={shop.reviewCount} averageRating={shop.averageRating} hasReviewed={shop.hasReviewed} />
        </div>
      </div>
      <p className="mb-0 mt-4 max-w-[800px] text-[13px] leading-relaxed text-[#d0c4c5]">Shop locations are provided by owners and checked by Sahalak. Please confirm the road and shop details when travelling.</p>
    </div>
  );
}
