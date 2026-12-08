import Link from "next/link";

export const metadata = {
  title: "For business | Sahalak",
  description:
    "Learn how Sahalak brings local shops, markets and staffing requests together.",
};

export default function ForBusinessPage() {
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
      <style>{`.for-business-root{background-image:radial-gradient(ellipse at 10% 20%,rgba(91,59,43,.39),transparent 38%),radial-gradient(ellipse at 95% 90%,rgba(12,30,60,.54),transparent 38%)}`}</style>
      <div className="for-business-root">
        <header className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 border-b border-[var(--border)] px-4">
          <Link href="/about-sahalak" className="flex min-w-0 items-center gap-3 no-underline">
            <span className="grid size-[34px] shrink-0 place-items-center rounded-[11px] bg-[var(--lime)] text-sm font-extrabold text-[#14170b]">s</span>
            <span className="font-[Manrope,system-ui,sans-serif] text-lg font-extrabold tracking-[-.035em] text-[var(--text)]">Sahalak</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--muted)]" aria-label="Public pages">
            <Link href="/for-business" aria-current="page" className="no-underline digest text-black">For business</Link>
            <Link href="/about-sahalak" className="no-underline transition-colors hover:text-[var(--lime)]">About Sahalak</Link>
            <Link href="/for-workers" className="no-underline transition-colors hover:text-[var(--lime)]">For workers</Link>
            <Link href="/contact" className="no-underline transition-colors hover:text-[var(--lime)]">Contact</Link>
            <Link href="/how-it-works" className="no-underline transition-colors hover:text-[var(--lime)]">How it works</Link>
          </nav>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8">
          <section className="grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
            <div className="min-w-0">
              <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">For business</span>
              <h1 className="mb-3 text-[clamp(42px,9vw,75px)] font-extrabold leading-[1.06] tracking-[-.055em] text-[var(--text)]">Your shop, part of the local market.</h1>
              <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-[var(--muted)]">
                Sahalak brings together local shops and workers, with a focus on markets, work types and clear information.
              </p>
            </div>
            <div className="flex items-center justify-center">
              <svg className="h-auto w-full max-w-[360px]" viewBox="0 0 360 260" aria-hidden="true" focusable="false">
                <circle cx="180" cy="130" r="105" fill="#24477f" opacity=".25" />
                <circle cx="180" cy="130" r="83" fill="none" stroke="#72a9ff" opacity=".22" />
                <path d="M43 218h274" stroke="#d0c4c5" opacity=".3" />
                <g strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M95 114h170v100H95z" fill="#342a29" stroke="#d0c4c5" />
                  <path d="M85 114l20-45h150l20 45" fill="#24477f" stroke="#72a9ff" />
                  <path d="M86 114c0 18 28 18 28 0 0 18 28 18 28 0 0 18 28 18 28 0 0 18 28 18 28 0 0 18 28 18 28 0 0 18 22 18 22 0" stroke="#d4ff19" />
                  <path d="M112 143h62v46h-62zM200 140h45v74h-45z" stroke="#d0c4c5" />
                  <path d="M220 168h1" stroke="#d4ff19" strokeWidth="6" />
                  <path d="M125 157h36M125 170h25" stroke="#72a9ff" />
                </g>
              </svg>
            </div>
          </section>

          <div className="mt-8 space-y-8">
            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="presence">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Local presence</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">Help people discover your shop</h2>
              <div className="space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                <p>
                  A shop is more than a name. Its market, location and details help
                  people understand where it is and what they can find there.
                </p>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Your market</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Approved shops are associated with local markets, giving customers a way to explore shops in an area.</div>
                </article>
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Your shop details</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Clear information about your shop helps customers recognise it and understand what it offers.</div>
                </article>
                <article className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]">
                  <h3 className="mb-2 text-base font-bold text-[var(--text)]">Photos and videos</h3>
                  <div className="text-sm leading-relaxed text-[var(--muted)]">Images of your shop and its products can give people a better sense of what to expect.</div>
                </article>
              </div>
            </section>

            <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.1)]" id="staffing">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[var(--muted)]">Staffing</span>
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">Connect work with local preferences</h2>
              <div className="space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                <p>
                  Staffing requests can be understood in the context of the market and
                  type of work involved. Workers use those preferences when looking at
                  matching requests.
                </p>
              </div>
              <ol className="mt-4 space-y-4">
                {[
                  { title: "Describe the work", description: "Consider the market, work type and shift details workers need to understand the request." },
                  { title: "Consider applications", description: "Workers can review relevant requests and express interest through applications." },
                  { title: "Review the details", description: "Applications and listings are subject to review and approval; a match is not a guarantee of an arrangement." },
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
              <h2 className="mb-3 text-xl font-bold tracking-tight text-[var(--text)]">Explore Sahalak</h2>
              <div className="space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                <p>
                  See how the pieces fit together, or explore information about
                  Sahalak and local businesses.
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
              <Link href="/for-business" aria-current="page" className="no-underline text-[var(--lime)]">For business</Link>
              <Link href="/about-sahalak" className="no-underline transition-colors hover:text-[var(--lime)]">About Sahalak</Link>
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
