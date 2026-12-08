import Link from "next/link";

export const metadata = {
  title: "How it works | Sahalak",
  description:
    "Explore how Sahalak organizes local market discovery and worker matching.",
};

export default function HowItWorksPage() {
  return (
    <div
      className="min-h-screen bg-[#06070a] px-4 py-6 font-[DM_Sans,system-ui,sans-serif] text-[#efedef] sm:px-7 sm:py-8"
      style={{
        colorScheme: "dark",
        "--text": "#efedef",
        "--muted": "#c4b9ba",
        "--lime": "#d4ff19",
        "--blue": "#72a9ff",
        "--border": "rgba(235, 224, 220, .21)",
        "--surface": "linear-gradient(135deg, rgba(99,71,56,.87), rgba(54,37,32,.94) 64%, rgba(30,31,39,.96))",
        "--heading": '"Manrope", sans-serif',
        "--body": '"DM Sans", sans-serif',
      }}
    >
      <style>{`.how-it-works-root{background-image:radial-gradient(ellipse at 10% 20%,rgba(91,59,43,.39),transparent 38%),radial-gradient(ellipse at 95% 90%,rgba(12,30,60,.54),transparent 38%)}`}</style>
      <div className="how-it-works-root">
        <header className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 border-b border-[var(--border)] px-4">
          <Link href="/about-sahalak" className="flex min-w-0 items-center gap-3 no-underline">
            <span className="grid size-[34px] shrink-0 place-items-center rounded-[11px] bg-[var(--lime)] text-sm font-extrabold text-[#14170b]">s</span>
            <span className="font-[Manrope,system-ui,sans-serif] text-lg font-extrabold tracking-[-.035em] text-[var(--text)]">Sahalak</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--muted)]" aria-label="Public pages">
            <Link href="/for-business" className="no-underline transition-colors hover:text-[var(--lime)]">For business</Link>
            <Link href="/about-sahalak" className="no-underline transition-colors hover:text-[var(--lime)]">About Sahalak</Link>
            <Link href="/for-workers" className="no-underline transition-colors hover:text-[var(--lime)]">For workers</Link>
            <Link href="/contact" className="no-underline transition-colors hover:text-[var(--lime)]">Contact</Link>
            <Link href="/how-it-works" aria-current="page" className="no-underline text-[var(--lime)]">How it works</Link>
          </nav>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8">
          <section className="grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
            <div className="min-w-0">
              <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">How it works</span>
              <h1 className="mb-3 text-[clamp(42px,9vw,75px)] font-extrabold leading-[1.06] tracking-[-.055em] text-[var(--text)]">From local markets to matching requests.</h1>
              <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-[var(--muted)]">
                Explore approved shops in active markets, or learn how workers and shops connect through preferences, requests, and applications.
              </p>
            </div>
            <div className="flex items-center justify-center">
              <svg className="h-auto w-full max-w-[360px]" viewBox="0 0 360 260" aria-hidden="true" focusable="false">
                <circle cx="180" cy="130" r="105" fill="#24477f" opacity=".25" />
                <circle cx="180" cy="130" r="83" fill="none" stroke="#72a9ff" opacity=".22" />
                <path d="M43 218h274" stroke="#d0c4c5" opacity=".3" />
                <g strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M85 172c36-70 63-82 95-42s55 34 95-48" stroke="#72a9ff" strokeDasharray="7 9" />
                  <circle cx="85" cy="172" r="23" fill="#342a29" stroke="#d4ff19" />
                  <circle cx="180" cy="130" r="23" fill="#342a29" stroke="#d4ff19" />
                  <circle cx="275" cy="82" r="23" fill="#342a29" stroke="#d4ff19" />
                  <path d="M79 172h12M180 124v12M174 130h12M269 82l4 4 8-9" stroke="#f3eff0" />
                  <path d="M61 205h48M156 163h48M251 115h48" stroke="#d0c4c5" opacity=".5" />
                </g>
              </svg>
            </div>
          </section>

          <div className="mt-8 space-y-8">
            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="discover">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Discover</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">Explore a local market</h2>
              <ol className="mt-4 space-y-4">
                {[
                  { title: "Choose a market", description: "Start with an active market to see what is available." },
                  { title: "Browse approved shops", description: "Market pages show approved shops with confirmed locations. Listings vary by market." },
                  { title: "Explore shop information", description: "Shop details and photos can help visitors understand what they may find." },
                ].map((item, index) => (
                  <li key={item.title} className="flex gap-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[var(--lime)]/40 bg-[var(--lime)]/10 font-mono text-xs font-bold text-[var(--lime)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="mb-1 text-base font-bold text-[var(--text)]">{item.title}</h3>
                      <div className="text-sm leading-relaxed text-[var(--muted)]">{item.description}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="matching">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Matching</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">From preferences to applications</h2>
              <ol className="mt-4 space-y-4">
                {[
                  { title: "Choose preferences", description: "Workers can select preferred markets and work types." },
                  { title: "Review matching requests", description: "Approved workers can browse requests from approved shops and consider their details." },
                  { title: "Apply and follow the status", description: "Workers can apply to a request and keep track of their application status." },
                ].map((item, index) => (
                  <li key={item.title} className="flex gap-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[var(--lime)]/40 bg-[var(--lime)]/10 font-mono text-xs font-bold text-[var(--lime)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="mb-1 text-base font-bold text-[var(--text)]">{item.title}</h3>
                      <div className="text-sm leading-relaxed text-[var(--muted)]">{item.description}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="next-steps">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Next steps</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">Learn more about your side</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">For businesses</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">See how Sahalak presents shops in local markets and supports connections with workers.</div>
                </article>
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">For workers</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Learn more about preferences, matching requests, and applications.</div>
                </article>
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">About Sahalak</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Get an overview of the people and markets the platform brings together.</div>
                </article>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/for-business" className="inline-flex min-h-11 items-center gap-2 rounded-[13px] bg-[var(--lime)] px-6 text-sm font-bold text-[#14170b] no-underline transition-colors hover:bg-[#e3ff62]">
                  For business →
                </Link>
                <Link href="/for-workers" className="inline-flex min-h-11 items-center gap-2 rounded-[13px] border border-[var(--border)] px-6 text-sm font-bold text-[var(--text)] no-underline transition-colors hover:border-[var(--lime)] hover:text-[var(--lime)]">
                  For workers →
                </Link>
                <Link href="/about-sahalak" className="inline-flex min-h-11 items-center gap-2 rounded-[13px] border border-[var(--border)] px-6 text-sm font-bold text-[var(--text)] no-underline transition-colors hover:border-[var(--lime)] hover:text-[var(--lime)]">
                  About Sahalak →
                </Link>
              </div>
            </section>
          </div>
        </main>

        <footer className="mx-auto max-w-6xl border-t border-[var(--border)] px-4 py-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <strong className="text-[var(--text)]">Sahalak</strong>
              <p className="text-sm text-[var(--muted)]">Local markets, made easier.</p>
            </div>
            <nav className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--muted)]" aria-label="Footer navigation">
              <Link href="/for-business" className="no-underline transition-colors hover:text-[var(--lime)]">For business</Link>
              <Link href="/about-sahalak" className="no-underline transition-colors hover:text-[var(--lime)]">About Sahalak</Link>
              <Link href="/for-workers" className="no-underline transition-colors hover:text-[var(--lime)]">For workers</Link>
              <Link href="/contact" className="no-underline transition-colors hover:text-[var(--lime)]">Contact</Link>
              <Link href="/how-it-works" aria-current="page" className="no-underline text-[var(--lime)]">How it works</Link>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
