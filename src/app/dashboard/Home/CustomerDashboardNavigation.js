import Link from "next/link";
import LogoutButton from "@/app/components/LogoutButton";

const links = [
  { href: "#customer-home", label: "Overview", icon: "overview" },
  { href: "/markets", label: "Explore markets", icon: "markets" },
  { href: "#worker", label: "Worker options", icon: "worker" },
];

export default function CustomerDashboardNavigation({ name, workerStatus, children }) {
  const initials = name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "S";
  return (
    <div className="mx-auto grid min-h-svh max-w-[1680px] lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside aria-label="Customer dashboard" className="sticky top-0 hidden h-svh flex-col border-r border-white/10 bg-[#111216] px-4 py-7 text-[#d0c4c5] lg:flex">
        <Link href="/dashboard/Home" className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-white no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19]">
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-[11px] bg-[#d4ff19] text-sm font-extrabold text-[#11130a]">S</span>
          <span className="text-lg font-bold tracking-tight">Sahalak</span>
        </Link>
        <p className="mb-3 mt-12 px-3 font-mono text-[10px] font-semibold uppercase tracking-[.17em] text-[#b3a8a7]">Customer space</p>
        <nav aria-label="Customer navigation" className="grid gap-1">
          {links.map((link, index) => <DashboardLink key={link.href} link={link} active={index === 0} />)}
        </nav>
        <div className="mt-auto border-t border-white/10 pt-5">
          <div className="flex min-w-0 items-center gap-3 rounded-xl bg-white/[.04] p-3">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#24477f] text-xs font-bold text-[#efedef]">{initials}</span>
            <span className="min-w-0 truncate text-sm font-semibold text-[#efedef]">{name || "Your account"}</span>
          </div>
          <LogoutButton className="mt-3 inline-flex min-h-10 w-full items-center rounded-xl px-3 text-sm font-semibold text-[#d0c4c5] transition-colors hover:bg-white/[.06] hover:text-[#f3eff0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19]" />
        </div>
      </aside>

      <div className="min-w-0 pb-20 lg:pb-8">
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-3 border-b border-white/10 bg-[#111216] px-4 supports-[backdrop-filter]:bg-[#111216]/95 supports-[backdrop-filter]:backdrop-blur-sm sm:px-7 lg:px-9">
          <div className="min-w-0">
            <p className="mb-0.5 truncate text-[11px] font-medium text-[#d0c4c5]">Sahalak <span aria-hidden="true">/</span> <span className="text-[#f3eff0]">Customer</span></p>
            <p className="mb-0 truncate text-xs text-[#d0c4c5]">{name ? `Welcome, ${name}` : "Welcome back"}</p>
          </div>
          {workerStatus === "approved" && <Link href="/worker/dashboard" className="inline-flex min-h-10 shrink-0 items-center rounded-[13px] bg-[#d4ff19] px-3 text-xs font-bold text-[#11130a] no-underline transition-colors hover:bg-[#e3ff62] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none sm:px-4 dashitem sm:text-sm">Worker view <span aria-hidden="true" className="ml-2">↗</span></Link>}
        </header>
        <nav aria-label="Customer navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-white/10 bg-[#111216] px-2 pb-[max(env(safe-area-inset-bottom),.35rem)] pt-2 supports-[backdrop-filter]:bg-[#111216]/95 supports-[backdrop-filter]:backdrop-blur-sm lg:hidden">
          {links.map((link, index) => <DashboardLink key={link.href} link={link} active={index === 0} compact />)}
        </nav>
        {children}
      </div>
    </div>
  );
}

function DashboardLink({ link, active, compact = false }) {
  const className = compact
    ? `flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-semibold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#d4ff19] ${active ? "text-[#d4ff19]" : "text-[#d0c4c5] hover:bg-white/[.05]"}`
    : `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19] motion-reduce:transition-none ${active ? "border border-[#72a9ff]/50 bg-[#24477f] text-white" : "text-[#d0c4c5] hover:bg-white/[.06] hover:text-white"}`;
  return <Link href={link.href} aria-current={active ? "page" : undefined} className={className}><Icon name={link.icon} active={active} /><span className={compact ? "max-w-full truncate" : ""}>{link.label}</span></Link>;
}

function Icon({ name, active }) {
  const paths = {
    overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    markets: <><path d="M3 10h18M5 10v10h14V10M3 10l2-6h14l2 6M9 20v-6h6v6" /><path d="M7 4l1 6M12 4v6M17 4l-1 6" /></>,
    worker: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-1.5a7 7 0 0 1 14 0V21z" /></>,
  };
  return <svg aria-hidden="true" className={active ? "size-[18px] text-[#d4ff19]" : "size-[18px]"} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
