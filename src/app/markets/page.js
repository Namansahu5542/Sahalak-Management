import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getMarkets } from "@/app/lib/markets";
import { auth } from "@/app/lib/auth/auth";

export const metadata = {
  title: "Find a market | Sahalak",
  description: "Browse active local markets and find shops near you.",
};

const marketPhoto = "https://api.vkdindustries.com/media/a2c3951b-688b-4d93-8e3f-65b6c6df7417.jpg";

export default function MarketsPage() {
  return (
    <main className="markets-page min-h-svh bg-[#06070a] text-[#efedef]">
      <style>{`
        .markets-page { background: radial-gradient(ellipse at 10% 20%, rgba(91,59,43,.39), transparent 38%), radial-gradient(ellipse at 95% 90%, rgba(12,30,60,.54), transparent 38%), #06070a; font-family: "DM Sans", system-ui, sans-serif; }
        .markets-page :is(h1,h2) { font-family: Manrope, "DM Sans", system-ui, sans-serif; }
        .markets-page :where(a,button):focus-visible { outline: 3px solid #d4ff19; outline-offset: 4px; }
        .market-photo-card { transition: border-color .2s ease, transform .2s ease; }
        .market-photo-card:hover { border-color: #72a9ff; transform: translateY(-2px); }
        .market-photo-card:hover .market-photo-arrow { transform: translateX(4px); }
        .market-photo-arrow { transition: transform .2s ease; }
        @media (prefers-reduced-motion: reduce) { .market-photo-card, .market-photo-arrow { transition: none; } }
      `}</style>

      <Suspense fallback={<MarketHeaderShell showSignIn={false} />}>
        <MarketHeader />
      </Suspense>

      <div className="mx-auto w-full max-w-[1344px] px-4 sm:px-8 lg:px-10">
        <div className="grid gap-9 pb-8 pt-8 min-[600px]:pt-12 min-[900px]:min-h-[calc(100svh+180px)] min-[900px]:grid-cols-[minmax(0,1.08fr)_minmax(340px,.92fr)] min-[900px]:items-stretch min-[900px]:gap-[clamp(28px,5vw,72px)]">
          <section aria-labelledby="markets-title" className="min-w-0 min-[900px]:pt-[clamp(20px,6vh,70px)]">
            <p className="mb-0 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#d0c2bf] before:size-[7px] before:rounded-full before:bg-[#d4ff19] before:content-['']">
              Explore nearby
            </p>
            <h1 id="markets-title" className="mb-0 mt-[15px] max-w-[650px] text-[clamp(42px,9vw,75px)] font-extrabold leading-[1.06] tracking-[-.055em]">
              Find your market<span className="text-[#d4ff19]">.</span>
            </h1>
            <p className="mb-0 mt-[18px] max-w-[500px] text-base leading-[1.7] text-[#d2c6c6]">
              Choose an active market to browse its approved local shops.
            </p>
            <div className="mt-8">
              <Suspense fallback={<p className="mb-0 text-sm text-[#d2c6c6]" aria-busy="true">Loading markets…</p>}>
                <ActiveMarkets />
              </Suspense>
            </div>
          </section>

          <aside aria-label="Market inspiration" className="min-w-0">
            <div className="mx-auto w-full max-w-[450px] min-[900px]:sticky min-[900px]:top-[max(24px,calc((100svh-min(72svh,620px))/2))]">
              <figure className="flex flex-col overflow-hidden rounded-[25px] border border-[rgba(235,224,220,.22)] bg-[radial-gradient(circle_at_90%_5%,rgba(58,102,170,.3),transparent_38%),linear-gradient(145deg,#47332a,#211d20_65%,#111722)] p-[13px] shadow-[inset_0_1px_0_rgba(255,255,255,.06),0_20px_60px_rgba(0,0,0,.2)] min-[900px]:h-[min(72svh,620px)]">
                <div className="flex items-center justify-between gap-3 px-[5px] pb-[13px] pt-1 text-[10px] font-bold uppercase tracking-[.13em] text-[#e1d5d4]">
                  <span>Explore local</span>
                  <span className="text-[#d4ff19]">Sahalak</span>
                </div>
                <div className="relative aspect-[4/5] overflow-hidden rounded-[15px] border border-white/[.12] bg-[#221b1b] min-[900px]:min-h-0 min-[900px]:flex-1 min-[900px]:aspect-auto">
                  <Image
                    src={marketPhoto}
                    alt="A lantern-lit staircase among rustic buildings at night"
                    fill
                    unoptimized
                    sizes="(min-width: 900px) 42vw, (min-width: 600px) 450px, calc(100vw - 58px)"
                    className="object-cover object-center"
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#06070a]/5 via-transparent to-[#06070a]/60" />
                  <figcaption className="absolute inset-x-[18px] bottom-[18px] text-white [text-shadow:0_2px_12px_rgba(0,0,0,.85)]">
                    <strong className="block font-[Manrope,system-ui,sans-serif] text-[clamp(19px,3vw,25px)] font-extrabold leading-tight tracking-[-.035em]">Every market has a story.</strong>
                    <span className="mt-1 block text-xs text-[#f1e6e1]">Find a place worth exploring.</span>
                  </figcaption>
                </div>
                <div aria-hidden="true" className="flex items-center justify-between gap-3 px-[5px] pb-0.5 pt-[14px] text-xs text-[#e0d3d2]">
                  <span>Made for your next discovery</span>
                  <span className="text-[17px] text-[#d4ff19]">✳</span>
                </div>
              </figure>
            </div>
          </aside>
        </div>

        <footer className="mt-3 flex flex-wrap justify-between gap-x-[18px] gap-y-2 border-t border-white/10 py-[18px] pb-[26px] text-xs text-[#d2c6c6]">
          <strong className="font-[Manrope,system-ui,sans-serif] text-[#e4dedf]">Sahalak</strong>
          <span>Local markets, made easier.</span>
        </footer>
      </div>
    </main>
  );
}

async function MarketHeader() {
  await connection();
  const session = await auth();
  return <MarketHeaderShell showSignIn={!session?.user} />;
}

function MarketHeaderShell({ showSignIn }) {
  return (
    <header className="border-b border-white/[.09] bg-black/20">
      <div className="mx-auto flex min-h-[68px] max-w-[1344px] items-center justify-between gap-5 px-4 sm:px-8 lg:px-10">
        <Link href="/" className="flex items-center gap-2.5 text-[21px] font-extrabold tracking-[-.035em] text-[#efedef] no-underline">
          <span aria-hidden="true" className="grid size-[34px] place-items-center rounded-[11px] bg-[#d4ff19] text-[19px] leading-none text-[#17190b]">s</span>
          Sahalak
        </Link>
        {showSignIn && <Link href="/choose-role/login" className="inline-flex min-h-11 items-center rounded-[13px] border border-[rgba(235,224,220,.28)] bg-[rgba(18,16,18,.3)] px-4 text-sm font-semibold text-[#efedef] no-underline transition-colors hover:border-[#72a9ff]">
          Sign in
        </Link>}
      </div>
    </header>
  );
}

async function ActiveMarkets() {
  await connection();
  const markets = await getMarkets();

  if (markets.length === 0) {
    return <p className="mb-0 rounded-2xl border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-6 text-sm text-[#d2c6c6]">
      There are no active markets yet. Please check back soon.
    </p>;
  }

  return (
    <ul aria-label="Markets" className="m-0 grid list-none gap-4 p-0">
      {markets.map((market) => (
        <li key={market.id}>
          <Link href={`/markets/${market.slug}`} className="market-photo-card relative block w-full min-w-0 overflow-hidden rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-6 text-left text-[#efedef] no-underline shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)] sm:p-[30px]">
            <span className="pointer-events-none absolute -right-[55px] -top-[65px] size-[180px] rounded-full bg-[radial-gradient(circle,rgba(114,169,255,.16),transparent_70%)]" aria-hidden="true" />
            <span className="relative block text-[11px] font-bold uppercase tracking-[.13em] text-[#e0d2d0]">{market.areaName}, {market.city}</span>
            <span className="relative mt-2 block font-[Manrope,system-ui,sans-serif] text-2xl font-extrabold leading-tight tracking-[-.035em]">{market.name}</span>
            <span className="relative mt-[26px] inline-flex items-center gap-2.5 text-[13px] font-bold text-[#d4ff19]">Browse shops <span aria-hidden="true" className="market-photo-arrow text-lg">→</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
