import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getMarkets } from "@/app/lib/markets";

export const metadata = {
  title: "Find a market | Sahalak",
  description: "Browse active local markets and find shops near you.",
};

export default function MarketsPage() {
  return (
    <main className="min-h-svh bg-[#090907] text-[#F5F3EF]">
      <header className="border-b border-[#6C5636]/50">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between px-4 sm:px-7">
          <Link href="/" className="text-lg font-extrabold tracking-[-.05em] text-[#F5F3EF] no-underline">Sahalak</Link>
          <Link href="/choose-role/login" className="text-xs font-semibold text-[#B99D73] no-underline">Sign in</Link>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-7">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#B99D73]">Explore nearby</p>
        <h1 className="mb-2 text-3xl font-extrabold tracking-[-.05em] sm:text-4xl">Find your market</h1>
        <p className="mb-8 max-w-xl text-sm text-[#F5F3EF]/60">Choose an active market to browse its approved local shops.</p>
        <Suspense fallback={<p className="text-sm text-[#F5F3EF]/55" aria-busy="true">Loading markets…</p>}>
          <ActiveMarkets />
        </Suspense>
      </div>
    </main>
  );
}

async function ActiveMarkets() {
  await connection();
  const markets = await getMarkets();

  if (markets.length === 0) {
    return <p className="rounded-2xl border border-[#6C5636]/60 p-6 text-sm text-[#F5F3EF]/60">There are no active markets yet. Please check back soon.</p>;
  }

  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
      {markets.map((market) => (
        <li key={market.id}>
          <Link href={`/markets/${market.slug}`} className="block rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-5 no-underline transition hover:border-[#B99D73]/60 hover:bg-[#6C5636]/20">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[.16em] text-[#B99D73]">{market.areaName}, {market.city}</p>
            <h2 className="mb-0 text-xl font-bold tracking-[-.03em] text-[#F5F3EF]">{market.name}</h2>
            <span className="mt-4 inline-block text-xs font-bold text-[#B99D73]">Browse shops <span aria-hidden="true">→</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
