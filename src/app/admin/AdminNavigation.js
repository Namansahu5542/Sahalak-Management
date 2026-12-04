"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin/shops", label: "Shops", icon: "S" },
  { href: "/admin/markets", label: "Markets", icon: "M" },
  { href: "/admin/workers", label: "Workers", icon: "W" },
];

function isCurrent(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminNavigation() {
  const pathname = usePathname() || "";

  return (
    <>
      <aside className="sticky top-0 hidden h-svh flex-col border-r border-white/10 bg-[linear-gradient(160deg,rgba(6,17,12,.94),rgba(23,23,23,.9))] px-5 py-6 shadow-[0_18px_50px_rgba(0,0,0,.2)] backdrop-blur-xl lg:flex">
        <Link href="/admin/shops" className="mb-9 flex min-h-12 items-center gap-3 text-base font-extrabold tracking-tight text-white no-underline">
          <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-[#A31C1B] text-sm font-extrabold text-white shadow-lg">S</span>
          <span>Sahalak <span className="block text-[10px] font-semibold uppercase tracking-[.19em] text-[#c3cbc6]">Admin workspace</span></span>
        </Link>

        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#aebbb3]">Review operations</p>
        <nav aria-label="Admin navigation" className="grid gap-1">
          {links.map(({ href, label, icon }) => {
            const current = isCurrent(pathname, href);
            return (
              <Link key={href} href={href} aria-current={current ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] ${current ? "bg-[#A31C1B]/35 text-white" : "text-[#d4ded7] hover:bg-white/[.07] hover:text-white"}`}>
                <span aria-hidden="true" className={`grid size-7 place-items-center rounded-lg text-[10px] font-bold ${current ? "bg-[#A31C1B] text-white" : "bg-white/[.07] text-[#c3cbc6]"}`}>{icon}</span>
                {label}
                {current && <span className="ml-auto size-1.5 rounded-full bg-[#f0a19c]" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-white/10 bg-white/[.045] p-4">
          <p className="mb-1 text-xs font-bold text-white">Privacy first</p>
          <p className="mb-0 text-xs leading-relaxed text-[#c3cbc6]">Open applicant documents only when needed. Keep signed links private.</p>
        </div>
        <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-semibold text-[#c3cbc6] no-underline hover:bg-white/[.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">← Visit Sahalak</Link>
      </aside>

      <header className="border-b border-white/10 bg-[#06110C]/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
          <Link href="/admin/shops" className="flex items-center gap-2 text-sm font-extrabold text-white no-underline">
            <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-[#A31C1B] text-xs text-white">S</span>
            Sahalak <span className="text-[10px] font-semibold uppercase tracking-wider text-[#c3cbc6]">Admin</span>
          </Link>
          <Link href="/" className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-[#c3cbc6] no-underline hover:bg-white/[.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Visit site</Link>
        </div>
        <nav aria-label="Admin navigation" className="flex gap-2 overflow-x-auto pb-1">
          {links.map(({ href, label }) => {
            const current = isCurrent(pathname, href);
            return <Link key={href} href={href} aria-current={current ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center rounded-lg border px-3 text-xs font-semibold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#f0a19c] ${current ? "border-[#A31C1B]/70 bg-[#A31C1B]/25 text-white" : "border-white/10 text-[#c3cbc6] hover:bg-white/[.06] hover:text-white"}`}>{label}</Link>;
          })}
        </nav>
      </header>
    </>
  );
}
