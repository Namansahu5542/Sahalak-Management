import Link from "next/link";

const links = [
  { href: "/worker/dashboard", label: "Overview", icon: "overview", current: true },
  { href: "/worker/inbox", label: "Request inbox", icon: "inbox" },
  { href: "/worker/applications", label: "My applications", icon: "applications" },
  { href: "/worker/activate", label: "Work preferences", icon: "preferences" },
];

export function WorkerDashboardSidebar({ name }) {
  return (
    <aside className="sticky top-0 hidden h-svh flex-col border-r border-white/10 bg-[#07120d] px-4 py-7 text-[#C3CBC6] lg:flex" aria-label="Worker dashboard">
      <Link href="/worker/dashboard" className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-white no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]">
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-[#A31C1B] text-sm font-extrabold text-white">S</span>
        <span className="text-lg font-bold tracking-tight">Sahalak</span>
      </Link>

      <p className="mb-3 mt-12 px-3 font-mono text-[10px] font-semibold uppercase tracking-[.17em] text-[#82958A]">Worker space</p>
      <nav aria-label="Worker navigation" className="grid gap-1">
        {links.map((link) => <NavigationLink key={link.href} link={link} />)}
      </nav>

      <div className="mt-auto border-t border-white/10 pt-5">
        <p className="mb-3 px-2 text-[10px] leading-relaxed text-[#9EAAA3]">This is your worker view on the same Sahalak account.</p>
        <div className="flex min-w-0 items-center gap-3 rounded-xl bg-white/[.04] p-3">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#173328] text-xs font-bold text-[#DCEEE1]">{initials(name)}</span>
          <span className="min-w-0 truncate text-sm font-semibold text-[#F5F5F2]">{name || "Worker"}</span>
        </div>
      </div>
    </aside>
  );
}

export function WorkerDashboardTopbar({ name }) {
  return (
    <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-3 border-b border-white/10 bg-[#101915] px-4 supports-[backdrop-filter]:bg-[#101915]/90 supports-[backdrop-filter]:backdrop-blur-sm sm:px-7 lg:px-9">
      <div className="min-w-0">
        <p className="mb-0.5 truncate text-[11px] font-medium text-[#9EAAA3]">Worker space <span aria-hidden="true">/</span> <span className="text-[#F5F5F2]">Overview</span></p>
        <p className="mb-0 truncate text-xs text-[#C3CBC6]">Welcome{ name ? `, ${name}` : " back"}</p>
      </div>
      <Link href="/dashboard/Home" className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-white/15 px-3 text-xs font-semibold text-[#F5F5F2] no-underline transition-colors hover:border-white/30 hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none sm:px-4 sm:text-sm">Customer view <span aria-hidden="true" className="ml-2 text-[#F0A19C]">↗</span></Link>
    </header>
  );
}



export function WorkerDashboardMobileNav() {
  return (
    <nav aria-label="Worker navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-white/10 bg-[#101915] px-1 pb-[max(env(safe-area-inset-bottom),.35rem)] pt-2 supports-[backdrop-filter]:bg-[#101915]/95 supports-[backdrop-filter]:backdrop-blur-sm lg:hidden">
      {links.map((link) => <NavigationLink key={link.href} link={link} compact />)}
    </nav>
  );
}

function NavigationLink({ link, compact = false }) {
  const active = link.current;
  return (
    <Link href={link.href} aria-current={active ? "page" : undefined} className={compact
      ? `flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[9px] font-semibold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#f0a19c] ${active ? "text-[#F0A19C]" : "text-[#AEB9B2] hover:bg-white/[.05]"}`
      : `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none ${active ? "bg-[#173328] text-white" : "text-[#B6C2BA] hover:bg-white/[.06] hover:text-white"}`}>
      <Icon name={link.icon} active={active} />
      <span className={compact ? "max-w-full truncate" : ""}>{link.label}</span>
    </Link>
  );
}

function Icon({ name, active }) {
  const paths = {
    overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    inbox: <><path d="M4 5.5h16v13H4z" /><path d="m4.5 7 7.5 6 7.5-6" /><path d="M4 15h4l1.5 2h5L16 15h4" /></>,
    applications: <><path d="M7 3.5h7l4 4v13H7z" /><path d="M14 3.5v4h4M10 12h5M10 16h5" /></>,
    preferences: <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="9" cy="6" r="2" /><circle cx="15" cy="12" r="2" /><circle cx="8" cy="18" r="2" /></>,
  };
  return <svg aria-hidden="true" className={active ? "size-[18px] text-[#F0A19C]" : "size-[18px]"} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function initials(name) {
  return name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "W";
}
