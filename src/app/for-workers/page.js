import Link from "next/link";

export const metadata = {
  title: "For workers | Sahalak",
  description:
    "Learn about markets, work preferences and staffing requests on Sahalak.",
};

export default function ForWorkersPage() {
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
      <style>{`.for-workers-root{background-image:radial-gradient(ellipse at 10% 20%,rgba(91,59,43,.39),transparent 38%),radial-gradient(ellipse at 95% 90%,rgba(12,30,60,.54),transparent 38%)}`}</style>
      <div className="for-workers-root">
        <header className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 border-b border-[var(--border)] px-4">
          <Link href="/about-sahalak" className="flex min-w-0 items-center gap-3 no-underline">
            <span className="grid size-[34px] shrink-0 place-items-center rounded-[11px] bg-[var(--lime)] text-sm font-extrabold text-[#14170b]">s</span>
            <span className="font-[Manrope,system-ui,sans-serif] text-lg font-extrabold tracking-[-.035em] text-[var(--text)]">Sahalak</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--muted)]" aria-label="Public pages">
            <Link href="/for-business" className="no-underline transition-colors hover:text-[var(--lime)]">For business</Link>
            <Link href="/about-sahalak" className="no-underline transition-colors hover:text-[var(--lime)]">About Sahalak</Link>
            <Link href="/for-workers" aria-current="page" className="no-underline text-[var(--lime)]">For workers</Link>
            <Link href="/contact" className="no-underline transition-colors hover:text-[var(--lime)]">Contact</Link>
            <Link href="/how-it-works" className="no-underline transition-colors hover:text-[var(--lime)]">How it works</Link>
          </nav>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8">
          <section className="grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
            <div className="min-w-0">
              <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">For workers</span>
              <h1 className="mb-3 text-[clamp(42px,9vw,75px)] font-extrabold leading-[1.06] tracking-[-.055em] text-[var(--text)]">Find work connected to your local markets.</h1>
              <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-[var(--muted)]">
                Explore how Sahalak brings staffing requests and worker preferences together by market and type of work.
              </p>
            </div>
            <div className="flex items-center justify-center">
              <svg className="h-auto w-full max-w-[360px]" viewBox="0 0 360 260" aria-hidden="true" focusable="false">
                <circle cx="180" cy="130" r="105" fill="#24477f" opacity=".25" />
                <circle cx="180" cy="130" r="83" fill="none" stroke="#72a9ff" opacity=".22" />
                <path d="M43 218h274" stroke="#d0c4c5" opacity=".3" />
                <g strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="86" y="87" width="188" height="126" rx="18" fill="#342a29" stroke="#d0c4c5" />
                  <path d="M145 87V73c0-9 7-16 16-16h38c9 0 16 7 16 16v14" stroke="#72a9ff" />
                  <path d="M86 136h188M164 136v14h32v-14" stroke="#d4ff19" />
                  <circle cx="180" cy="177" r="17" fill="#24477f" stroke="#72a9ff" />
                  <path d="m172 177 6 6 11-12" stroke="#d4ff19" />
                  <path d="M105 106h22M233 106h22" stroke="#d0c4c5" opacity=".6" />
                </g>
              </svg>
            </div>
          </section>

          <div className="mt-8 space-y-8">
            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="preferences">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Your preferences</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">Start with the work that fits</h2>
              <div className="space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                <p>
                  Markets and work types provide the context for finding relevant
                  staffing requests. Think about where you want to work and the kind of
                  work you are interested in.
                </p>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Markets</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Choose the local markets where you would like to work.</div>
                </article>
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Work types</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Consider the types of work that match your interests.</div>
                </article>
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Request details</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Look at the shift and other details before deciding whether a request is right for you.</div>
                </article>
              </div>
            </section>

            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="applications">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Applications</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">From preferences to a request</h2>
              <ol className="mt-4 space-y-4">
                {[
                  { title: "Choose your preferences", description: "Select the markets and work types you are interested in." },
                  { title: "Review matching requests", description: "Look at open staffing requests that match those preferences and read the shift details." },
                  { title: "Apply and follow the outcome", description: "Applications are reviewed, and approval is not guaranteed. Check the status of an application to understand its outcome." },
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

            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="explore">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Learn more</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">Get to know Sahalak</h2>
              <div className="space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                <p>
                  Learn how Sahalak connects local markets, shops and workers, and
                  explore information for your next steps.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/how-it-works" className="inline-flex min-h-11 items-center gap-2 rounded-[13px] bg-[var(--lime)] px-6 text-sm font-bold text-[#14170b] no-underline transition-colors hover:bg-[#e3ff62]">
                  How it works →
                </Link>
                <Link href="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-[13px] border border-[var(--border)] px-6 text-sm font-bold text-[var(--text)] no-underline transition-colors hover:border-[var(--lime)] hover:text-[var(--lime)]">
                  Contact Sahalak →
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
              <Link href="/for-workers" aria-current="page" className="no-underline text-[var(--lime)]">For workers</Link>
              <Link href="/contact" className="no-underline transition-colors hover:text-[var(--lime)]">Contact</Link>
              <Link href="/how-it-works" className="no-underline transition-colors hover:text-[var(--lime)]">How it works</Link>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
