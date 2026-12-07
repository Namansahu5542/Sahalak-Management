"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { filterMarkets, getMarketCities } from "./market-filter.mjs";

export default function CustomerMarketBrowser({ markets, unavailable = false }) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");
  const cities = useMemo(() => getMarketCities(markets), [markets]);
  const visibleMarkets = useMemo(() => filterMarkets(markets, { query, city }), [city, markets, query]);

  return (
    <section id="markets" aria-labelledby="markets-title" className="scroll-mt-24">
      <div className="mb-6 rounded-[26px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)] sm:p-8">
        <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#d2c6c6]">Customer dashboard</p>
        <h1 id="markets-title" className="mb-2 max-w-2xl text-3xl font-extrabold leading-tight tracking-[-.04em] sm:text-4xl">What are you looking for?</h1>
        <p className="mb-5 max-w-xl text-sm leading-relaxed text-[#d2c6c6]">Search active markets by name or location, then browse their listed shops.</p>
        <label className="relative block min-w-0">
          <span className="sr-only">Search markets or locations</span>
          <svg aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-[#b3a8a7]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.2 4.2"/></svg>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search markets or locations" className="min-h-12 w-full rounded-[13px] border border-white/15 bg-[#06070a]/90 pl-10 pr-3 text-sm text-[#efedef] placeholder:text-[#b3a8a7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19]" />
        </label>
      </div>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#d2c6c6]">Explore nearby</p>
          <h2 className="mb-0 text-xl font-bold sm:text-2xl">Markets to explore</h2>
        </div>
        <Link href="/markets" className="inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-[#d4ff19] no-underline transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none">All markets <span aria-hidden="true" className="ml-1">→</span></Link>
      </div>

      {cities.length > 1 && <div className="mb-4 flex min-w-0 flex-wrap gap-2" role="group" aria-label="Filter markets by city">
          <FilterChip active={city === "all"} onClick={() => setCity("all")}>All cities</FilterChip>
          {cities.map((name) => <FilterChip key={name} active={city === name} onClick={() => setCity(name)}>{name}</FilterChip>)}
      </div>}

      <p className="mb-3 text-[11px] text-[#b3a8a7]" aria-live="polite">Showing {visibleMarkets.length} of {markets.length} active {markets.length === 1 ? "market" : "markets"}</p>
      {visibleMarkets.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#15141a] p-5 sm:p-6">
          <p className="mb-1 text-sm font-semibold text-[#efedef]">{unavailable ? "Markets are unavailable right now." : markets.length ? "No markets match your search." : "No active markets yet."}</p>
          <p className="mb-0 text-sm leading-relaxed text-[#d2c6c6]">{unavailable ? "We could not load active markets. Please try again in a little while." : markets.length ? "Try another market name, area, or city." : "Please check back as new markets become available."}</p>
          {(query || city !== "all") && <button type="button" onClick={() => { setQuery(""); setCity("all"); }} className="mt-4 inline-flex min-h-10 items-center rounded-xl border border-white/15 px-4 text-xs font-semibold text-[#efedef] transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none">Reset search and filters</button>}
        </div>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {visibleMarkets.map((market) => <li key={market.id} className="min-w-0">
          <Link href={`/markets/${market.slug}`} className="group flex h-full min-h-40 flex-col rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 text-left no-underline shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)] transition-colors hover:border-white/35 hover:bg-[#27242a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none">
              <span aria-hidden="true" className="mb-5 grid size-10 place-items-center rounded-xl border border-white/10 bg-[#06070a] text-[#d4ff19]"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h18M5 10v10h14V10M3 10l2-6h14l2 6M9 20v-6h6v6" /></svg></span>
              <p className="mb-1 truncate text-[10px] font-semibold uppercase tracking-[.13em] text-[#b3a8a7]">{market.areaName}, {market.city}</p>
              <span className="flex items-end justify-between gap-3">
                <span className="min-w-0 truncate text-base font-bold text-[#efedef]">{market.name}</span>
                <span aria-hidden="true" className="shrink-0 text-sm text-[#d4ff19] transition-transform group-hover:translate-x-1 motion-reduce:transform-none">→</span>
              </span>
            </Link>
          </li>)}
        </ul>
      )}
    </section>
  );
}

function FilterChip({ active, onClick, children }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`inline-flex min-h-9 items-center rounded-full border px-3 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none ${active ? "border-[#6ca4ff] bg-[#24477f] text-white" : "border-white/15 bg-white/[.04] text-[#d2c6c6] hover:border-white/25 hover:text-white"}`}>{children}</button>;
}
