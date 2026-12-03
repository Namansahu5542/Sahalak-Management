import Link from "next/link";

// Static shell only. Every admin PAGE checks the role itself (requireRole), so this holds nothing private.
export default function AdminLayout({ children }) {
  const linkClass = "rounded-full px-3 py-2 text-xs font-semibold text-[#F5F3EF]/70 no-underline transition hover:bg-[#6C5636]/25 hover:text-[#B99D73] sm:px-4 sm:text-sm";
  return (
    <div className="min-h-svh bg-[#090907] text-[#F5F3EF]">
      <header className="sticky top-0 z-20 border-b border-[#6C5636]/50 bg-[#090907]/95 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-7">
          <p className="mb-0 text-base font-extrabold tracking-[-.04em]">Sahalak <span className="ml-1 text-[10px] font-bold uppercase tracking-[.18em] text-[#B99D73]">Admin</span></p>
          <nav aria-label="Admin navigation" className="flex items-center gap-1">
            <Link href="/admin/shops" className={linkClass}>Shops</Link>
            <Link href="/admin/markets" className={linkClass}>Markets</Link>
            <Link href="/admin/workers" className={linkClass}>Workers</Link>
            <Link href="/" className={linkClass}>Site</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-7 sm:py-10">{children}</main>
    </div>
  );
}
