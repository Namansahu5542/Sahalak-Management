import Link from "next/link";

export const metadata = {
  title: "About Sahalak",
  description:
    "Learn how Sahalak brings local markets, approved shops, and workers together.",
};

export default function AboutSahalakPage() {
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
      <style>{`.about-root{background-image:radial-gradient(ellipse at 10% 20%,rgba(91,59,43,.39),transparent 38%),radial-gradient(ellipse at 95% 90%,rgba(12,30,60,.54),transparent 38%)}`}</style>
      <div className="about-root">
        <header className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 border-b border-[var(--border)] px-4">
          <Link href="/about-sahalak" className="flex min-w-0 items-center gap-3 no-underline">
            <span className="grid size-[34px] shrink-0 place-items-center rounded-[11px] bg-[var(--lime)] text-sm font-extrabold text-[#14170b]">s</span>
            <span className="font-[Manrope,system-ui,sans-serif] text-lg font-extrabold tracking-[-.035em] text-[var(--text)]">Sahalak</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--muted)]" aria-label="Public pages">
            <Link href="/for-business" className="no-underline transition-colors hover:text-[var(--lime)]">For business</Link>
            <Link href="/about-sahalak" aria-current="page" className="no-underline text-[var(--lime)]">About Sahalak</Link>
            <Link href="/for-workers" className="no-underline transition-colors hover:text-[var(--lime)]">For workers</Link>
            <Link href="/contact" className="no-underline transition-colors hover:text-[var(--lime)]">Contact</Link>
            <Link href="/how-it-works" className="no-underline transition-colors hover:text-[var(--lime)]">How it works</Link>
          </nav>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8">
          <section className="grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
            <div className="min-w-0">
              <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">About Sahalak</span>
              <h1 className="mb-3 text-[clamp(42px,9vw,75px)] font-extrabold leading-[1.06] tracking-[-.055em] text-[var(--text)]">Local markets, made easier.</h1>
              <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-[var(--muted)]">
                Sahalak brings market discovery and worker matching into one place, connecting the people who visit, run, and work in local shops.
              </p>
            </div>
            <div className="flex items-center justify-center">
              <svg className="h-auto w-full max-w-[360px]" viewBox="0 0 360 260" aria-hidden="true" focusable="false">
                <circle cx="180" cy="130" r="105" fill="#24477f" opacity=".25" />
                <circle cx="180" cy="130" r="83" fill="none" stroke="#72a9ff" opacity=".22" />
                <path d="M43 218h274" stroke="#d0c4c5" opacity=".3" />
                <g strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="180" cy="130" r="48" fill="#342a29" stroke="#d0c4c5" />
                  <path d="M158 133c12-24 32-24 44 0-12 24-32 24-44 0z" stroke="#d4ff19" />
                  <circle cx="180" cy="133" r="5" fill="#72a9ff" stroke="none" />
                  <circle cx="93" cy="91" r="15" fill="#24477f" stroke="#72a9ff" />
                  <circle cx="267" cy="91" r="15" fill="#24477f" stroke="#72a9ff" />
                  <circle cx="180" cy="218" r="15" fill="#24477f" stroke="#72a9ff" />
                  <path d="M106 100l34 20M254 100l-34 20M180 178v25" stroke="#d0c4c5" />
                  <path d="M79 63l8-8M273 56l8 8M75 177h17M268 177h17" stroke="#d4ff19" />
                </g>
              </svg>
            </div>
          </section>

          <div className="mt-8 space-y-8">
            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="idea">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">The idea</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">A clearer view of local markets</h2>
              <div className="space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                <p>
                  Exploring a market starts with knowing what is there. Sahalak brings
                  approved local shops together on market pages, where visitors can
                  discover shops and their confirmed locations. Listings depend on what
                  is currently available in each market.
                </p>
              </div>
            </section>

            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="audience">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Who it is for</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">One market, different needs</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Visitors</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Explore active markets and browse their approved shops.</div>
                </article>
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Businesses</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Present a shop to customers and learn about connecting with workers.</div>
                </article>
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Workers</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Choose preferred markets and work types, then explore matching requests from approved shops.</div>
                </article>
              </div>
            </section>

            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="explore">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Explore</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">Find your starting point</h2>
              <div className="space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                <p>
                  Whether you are looking after a shop or looking for work, learn more
                  about the relevant side of Sahalak and how matching fits in.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/for-business" className="inline-flex min-h-11 items-center gap-2 rounded-[13px] bg-[var(--lime)] px-6 text-sm font-bold text-[#14170b] no-underline transition-colors hover:bg-[#e3ff62]">
                  For business →
                </Link>
                <Link href="/for-workers" className="inline-flex min-h-11 items-center gap-2 rounded-[13px] border border-[var(--border)] px-6 text-sm font-bold text-[var(--text)] no-underline transition-colors hover:border-[var(--lime)] hover:text-[var(--lime)]">
                  For workers →
                </Link>
                <Link href="/how-it-works" className="inline-flex min-h-11 items-center gap-2 rounded-[13px] border border-[var(--border)] px-6 text-sm font-bold text-[var(--text)] no-underline transition-colors hover:border-[var(--lime)] hover:text-[var(--lime)]">
                  How it works →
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
              <Link href="/about-sahalak" aria-current="page" className="no-underline text-[var(--lime)]">About Sahalak</Link>
              <Link href="/for-workers" className="no-underline transition-colors hover:text-[var(--lime)]">For workers</Link>
              <Link href="/contact" className="no-underline transition-colors hover:text-[var(--lime)]">Contact</Link>
              <Link href="/how-it-works" className="no-underline transition-colors hover:text-[var(--lime)]">How it works</Link>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
