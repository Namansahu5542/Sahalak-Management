"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export default function CustomerMarketBrowser({ markets }) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");
  const cities = useMemo(() => [...new Set(markets.map((market) => market.city).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [markets]);
  const visibleMarkets = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return markets.filter((market) => {
      const matchesCity = city === "all" || market.city === city;
      const matchesQuery = !term || [market.name, market.areaName, market.city]
        .filter(Boolean).some((value) => value.toLocaleLowerCase().includes(term));
      return matchesCity && matchesQuery;
    });
  }, [city, markets, query]);

  return (
    <section id="markets" aria-labelledby="markets-title" className="scroll-mt-24">
      <div className="mb-6 rounded-[26px] border border-white/15 bg-[linear-gradient(125deg,rgba(23,23,23,.97),rgba(6,17,12,.96)_65%,rgba(97,23,21,.68))] p-5 shadow-[0_18px_50px_rgba(0,0,0,.24)] sm:p-8">
        <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#C3CBC6]">Customer dashboard</p>
        <h1 id="markets-title" className="mb-2 max-w-2xl text-3xl font-extrabold leading-tight tracking-[-.04em] sm:text-4xl">What are you looking for?</h1>
        <p className="mb-5 max-w-xl text-sm leading-relaxed text-[#C3CBC6]">Search active markets by name or location, then browse their listed shops.</p>
        <label className="relative block min-w-0">
          <span className="sr-only">Search markets or locations</span>
          <svg aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-[#9EAAA3]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.2 4.2"/></svg>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search markets or locations" className="min-h-12 w-full rounded-xl border border-white/15 bg-[#06110C]/90 pl-10 pr-3 text-sm text-[#F5F5F2] placeholder:text-[#9EAAA3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]" />
        </label>
      </div>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#C3CBC6]">Explore nearby</p>
          <h2 className="mb-0 text-xl font-bold sm:text-2xl">Markets to explore</h2>
        </div>
        <Link href="/markets" className="inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-[#F0A19C] no-underline transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none">All markets <span aria-hidden="true" className="ml-1">→</span></Link>
      </div>

      {cities.length > 1 && <div className="mb-4 flex min-w-0 flex-wrap gap-2" role="group" aria-label="Filter markets by city">
          <FilterChip active={city === "all"} onClick={() => setCity("all")}>All cities</FilterChip>
          {cities.map((name) => <FilterChip key={name} active={city === name} onClick={() => setCity(name)}>{name}</FilterChip>)}
      </div>}

      <p className="mb-3 text-[11px] text-[#AEB9B2]" aria-live="polite">Showing {visibleMarkets.length} of {markets.length} active {markets.length === 1 ? "market" : "markets"}</p>
      {visibleMarkets.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#101915] p-5 sm:p-6">
          <p className="mb-1 text-sm font-semibold text-[#F5F5F2]">{markets.length ? "No markets match your search." : "No active markets yet."}</p>
          <p className="mb-0 text-sm leading-relaxed text-[#C3CBC6]">{markets.length ? "Try another market name, area, or city." : "Please check back as new markets become available."}</p>
          {(query || city !== "all") && <button type="button" onClick={() => { setQuery(""); setCity("all"); }} className="mt-4 inline-flex min-h-10 items-center rounded-xl border border-white/15 px-4 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none">Reset search and filters</button>}
        </div>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {visibleMarkets.map((market) => <li key={market.id} className="min-w-0">
            <Link href={`/markets/${market.slug}`} className="group flex h-full min-h-40 flex-col rounded-2xl border border-white/10 bg-[linear-gradient(145deg,rgba(23,23,23,.95),rgba(11,33,26,.9))] p-5 text-left no-underline shadow-[0_14px_34px_rgba(0,0,0,.18)] transition-colors hover:border-white/25 hover:bg-[#171717] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none">
              <span aria-hidden="true" className="mb-5 grid size-10 place-items-center rounded-xl border border-white/10 bg-[#06110C] text-[#F0A19C]"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h18M5 10v10h14V10M3 10l2-6h14l2 6M9 20v-6h6v6" /></svg></span>
              <p className="mb-1 truncate text-[10px] font-semibold uppercase tracking-[.13em] text-[#AEB9B2]">{market.areaName}, {market.city}</p>
              <span className="flex items-end justify-between gap-3">
                <span className="min-w-0 truncate text-base font-bold text-[#F5F5F2]">{market.name}</span>
                <span aria-hidden="true" className="shrink-0 text-sm text-[#F0A19C] transition-transform group-hover:translate-x-1 motion-reduce:transform-none">→</span>
              </span>
            </Link>
          </li>)}
        </ul>
      )}
    </section>
  );
}

function FilterChip({ active, onClick, children }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`inline-flex min-h-9 items-center rounded-lg border px-3 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none ${active ? "border-[#A31C1B] bg-[#A31C1B] text-white" : "border-white/15 bg-[#171717] text-[#C3CBC6] hover:border-white/25 hover:text-white"}`}>{children}</button>;
}
