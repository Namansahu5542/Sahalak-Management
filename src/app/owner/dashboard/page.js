import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { getOwnerDashboard } from "@/app/lib/shops/owner-dashboard";
import OwnerMediaGallery from "./OwnerMediaGallery";
import OwnerHelpRequests from "./OwnerHelpRequests";
import ShopOpenToggle from "./ShopOpenToggle";
import CopyPublicLink from "./CopyPublicLink";
import ShopMapLinks from "@/app/components/ShopMapLinks";
import LogoutButton from "@/app/components/LogoutButton";

export const metadata = { title: "Owner dashboard | Sahalak" };

const PANEL_NAMES = { gallery: "Photos and videos", help: "Ask for help", status: "Shop status", profile: "Profile", reviews: "Customer reviews", preview: "See it as customers do", history: "Edit history" };
const navGroups = [
  ["Manage", [["status", "Shop status"], ["edit", "Profile"], ["gallery", "Photos and videos"]]],
  ["Insights", [["reviews", "Customer reviews"], ["history", "Edit history"]]],
  ["Preview", [["preview", "See it as customers do"]]],
];
const tokenStyle = { "--bg": "#0c0d10", "--g": "#f2f0ec", "--c": "#202126", "--r": "#d4ff19", "--ink": "#11130a", "--owner-muted": "#c8c6c0", "--owner-blue": "#72a9ff", "--owner-blue-bg": "#24477f", "--owner-border": "rgba(255,255,255,.10)", "--owner-surface": "#17181c" };

export default function OwnerDashboardPage({ searchParams }) {
  return <main style={tokenStyle} className="owner-dashboard-root relative isolate min-h-svh bg-[var(--bg)] text-[var(--g)] [font-family:'DM_Sans',Manrope,system-ui,sans-serif]">
    <style>{`.owner-dashboard-root :is(h1,h2,h3){font-family:Manrope,"DM Sans",system-ui,sans-serif}`}</style>
    <header className="relative z-10 sticky top-0 border-b border-[var(--owner-border)] bg-[rgba(6,7,10,.86)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-7">
        <div className="flex min-w-0 items-baseline gap-2"><Link href="/" className="rounded text-xl font-extrabold tracking-[-.04em] text-[var(--g)] no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--r)]">Sahalak</Link><span className="hidden text-sm text-[var(--owner-muted)] sm:inline">Dashboard › Shop details</span></div>
        <Link href="?panel=status" aria-label="Open shop details" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--owner-border)] bg-[image:var(--owner-surface)] px-4 text-sm font-semibold text-[var(--g)] no-underline hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--r)]"><span className="grid size-7 place-items-center rounded-full bg-[var(--r)] text-xs font-bold text-[var(--ink)]">S</span>Account ▾</Link>
      </div>
    </header>
    <div className="relative z-10">
      <Suspense fallback={<div className="mx-auto max-w-[1440px] px-4 py-8 text-sm text-[var(--owner-muted)] sm:px-7" aria-busy="true">Loading your owner workspace…</div>}>
        <OwnerDashboardContent searchParams={searchParams} />
      </Suspense>
    </div>
  </main>;
}

async function OwnerDashboardContent({ searchParams }) {
  await connection();
  const user = await requireRole(ROLES.OWNER, { callbackUrl: "/owner/dashboard" });
  const [shop, params] = await Promise.all([getOwnerDashboard(user.id), searchParams]);
  if (!shop) redirect("/owner/setup");
  const requested = typeof params?.panel === "string" ? params.panel : "gallery";
  const panel = Object.hasOwn(PANEL_NAMES, requested) ? requested : "gallery";
  const marketUrl = shop.marketSlug ? `/markets/${shop.marketSlug}` : "/markets";
  const checklist = [
    ["Shop photo", Boolean(shop.imageUrl)], ["Owner photo", Boolean(shop.ownerPhotoPath)],
    ["Categories", shop.categories.length > 0], ["Market location", Boolean(shop.marketId && shop.latitude && shop.longitude)],
    ["Road name", Boolean(shop.roadName)], ["Contact number", Boolean(shop.phone)], ["Gallery", shop.media.length >= 3],
  ];
  const completeCount = checklist.filter(([, done]) => done).length;

  return <div>
      <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-7 sm:px-7 sm:pt-8">
      <div className="mb-6 flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1"><p className="mb-2 text-sm text-[var(--owner-muted)]">Your shop</p><h1 className="mb-3 break-words text-4xl font-extrabold tracking-[-.045em] sm:text-5xl">{shop.shopName}</h1><div className="flex flex-wrap items-center gap-3"><StatusChip status={shop.status}/><ShopOpenToggle initialOpen={shop.isOpen}/>{shop.marketName ? <span className="text-sm text-[var(--owner-muted)]">{shop.marketName}{shop.areaName ? `, ${shop.areaName}` : ""}{shop.city ? ` · ${shop.city}` : ""}{shop.roadName ? ` · ${shop.roadName}` : ""}</span> : null}</div><div className="mt-4 max-w-[420px]"><p className="mb-1 text-xs font-bold">Profile {Math.round(completeCount / checklist.length * 100)}% complete <Link href="/owner/setup" className="font-medium text-[var(--r)] no-underline">Complete your profile</Link></p><div className="h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[var(--r)]" style={{ width: `${completeCount / checklist.length * 100}%` }}/></div></div></div>
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--owner-border)] bg-[image:var(--owner-surface)] p-3 sm:gap-3 sm:px-5 sm:py-4">
          <Stat label="Views · 7 days" value="—" />
          <Stat label="Directions · 7 days" value={shop.stats.navigate} />
          <Stat label="Search appearances" value="—" />
        </div>
      </div>

      <div className="grid gap-4 min-[880px]:grid-cols-[3fr_7fr]">
        <aside aria-label="Owner dashboard sections" className="flex flex-col rounded-[26px] border border-[var(--owner-border)] bg-[image:var(--owner-surface)] p-3 shadow-[0_24px_90px_rgba(0,0,0,.3)] sm:p-4">
          <nav className="grid gap-5" aria-label="Dashboard panels">
            {navGroups.map(([group, items]) => <div key={group}><p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[.18em] text-[var(--owner-muted)]/70">{group}</p><div className="grid gap-1">{items.map(([key,label]) => key === "edit" ? <Link key={key} href="/owner/setup" className="flex min-h-11 items-center rounded-xl border border-transparent px-3 text-sm font-medium text-[var(--owner-muted)] no-underline hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--r)]">{label}<span className="ml-auto" aria-hidden="true">↗</span></Link> : <Link key={key} href={`?panel=${key}`} aria-current={panel === key ? "page" : undefined} className={`relative flex min-h-11 items-center rounded-xl border px-3 text-sm no-underline transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--r)] ${panel === key ? "border-[var(--owner-blue)]/60 bg-[var(--owner-blue-bg)] text-[var(--g)]" : "border-transparent text-[var(--owner-muted)] hover:bg-white/5"}`}><span className={panel === key ? "absolute bottom-2 left-0 top-2 w-1 rounded-r bg-[var(--r)]" : ""}/><span className="pl-1">{label}</span></Link>)}</div></div>)}
            <div><p className=" mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[.18em] text-(--owner-muted)/70">Actions</p><Link href="?panel=help" aria-current={panel === "help" ? "page" : undefined} className="flex min-h-11 dashitem  items-center rounded-xl bg-(--r) px-4 text-sm font-bold no-underline hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 text-[#6e3817] ">Ask for help <span className="ml-auto" aria-hidden="true">＋</span></Link></div>
          </nav>
          <div className="mt-auto pt-5"><div className="rounded-2xl border border-[var(--owner-border)] bg-[rgba(6,7,10,.3)] p-4">
            <div className="mb-3 flex items-center justify-between gap-2"><h2 className="mb-0 text-sm font-bold text-[var(--g)]">Profile checklist</h2><span className="text-xs text-[var(--owner-muted)]">{completeCount}/{checklist.length}</span></div>
            <ul className="m-0 grid list-none gap-2 p-0 text-xs text-[var(--owner-muted)]">{checklist.map(([label, done])=><li key={label} className="flex items-start gap-2"><span aria-hidden="true" className={done?"text-[var(--r)]":"text-[var(--owner-muted)]/55"}>{done?"✓":"○"}</span>{label}</li>)}<li className="flex items-start gap-2 text-[var(--owner-muted)]/55"><span aria-hidden="true">○</span>Opening hours (coming soon)</li></ul>
            <div className="mt-4 border-t border-[var(--owner-border)] pt-3"><p className="mb-2 text-xs font-semibold text-[var(--g)]">Share your market</p><CopyPublicLink href={marketUrl}/></div>
          </div></div>
        </aside>

        <section key={panel} aria-labelledby="active-panel-title" className="owner-dashboard-panel owner-panel-appear min-h-[520px] rounded-2xl border border-[var(--owner-border)] bg-[image:var(--owner-surface)] p-5 text-[var(--g)] sm:p-7">
          <style>{`@keyframes owner-panel-in{from{opacity:.45;transform:translateY(5px)}to{opacity:1;transform:none}}.owner-panel-appear{animation:owner-panel-in .25s ease-out both}.owner-dashboard-panel :where(a,button,input,select,textarea):focus-visible{outline:2px solid var(--r);outline-offset:3px}@media(prefers-reduced-motion:reduce){.owner-panel-appear{animation:none}}`}</style>
          <h2 id="active-panel-title" className="sr-only">{PANEL_NAMES[panel]}</h2>
          {panel === "gallery" ? <OwnerMediaGallery initialMedia={shop.media}/> : null}
          {panel === "help" ? <OwnerHelpRequests initialRequests={shop.requests} shopStatus={shop.status}/> : null}
          {panel === "status" ? <StatusPanel shop={shop}/> : null}
          {panel === "profile" ? <ProfilePanel shop={shop}/> : null}
          {panel === "reviews" ? <ReviewsPanel/> : null}
          {panel === "preview" ? <PreviewPanel shop={shop} marketUrl={marketUrl}/> : null}
          {panel === "history" ? <HistoryPanel entries={shop.history}/> : null}
        </section>
      </div>
    </div>
  </div>;
}

function Stat({label,value}) { return <div className="min-w-0 px-2 py-1 sm:min-w-32 sm:px-3"><p className="mb-1 truncate text-[10px] leading-tight text-[var(--owner-muted)] sm:text-xs">{label}</p><p className="mb-0 truncate text-lg font-extrabold text-[var(--r)] sm:text-2xl">{value}</p></div>; }
function StatusChip({status}) { const label={verified:"Approved",pending:"Pending review",rejected:"Rejected"}[status]||"Status unavailable"; return <span className={`rounded-full border px-3 py-1.5 text-xs font-bold ${status==="verified"?"border-[var(--owner-blue)] bg-[var(--owner-blue-bg)] text-[var(--g)]":status==="rejected"?"border-rose-400/60 bg-rose-950/60 text-rose-100":"border-amber-300/40 bg-amber-950/50 text-amber-100"}`}>{label}</span>; }

function StatusPanel({shop}) { return <div><h2 className="mb-2 text-2xl font-bold tracking-tight">Shop status</h2><p className="mb-5 text-sm text-[var(--g)]/75">Your shop details and review state.</p><div className="grid gap-3 sm:grid-cols-2">{[["Shop",shop.shopName],["Market",shop.marketName||"Not selected"],["City",shop.city||"Not available"],["Categories",shop.categories.length?shop.categories.join(" · "):"None selected"],["Address",shop.address],["Road or landmark",shop.roadName||"Not added"],["Contact number",shop.phone]].map(([label,value])=><div key={label} className="rounded-2xl bg-[var(--c)]/65 p-4"><p className="mb-1 text-xs font-semibold text-[var(--g)]/60">{label}</p><p className="mb-0 break-words text-sm font-medium text-[var(--g)]">{value}</p></div>)}</div>{shop.status==="pending"?<p className="mt-5 rounded-xl bg-[var(--c)] p-4 text-sm">Your shop stays hidden from customers until an admin reviews it.</p>:null}{shop.status==="rejected"?<div className="mt-5 rounded-xl bg-[var(--r)]/15 p-4"><p className="mb-1 font-bold text-[var(--ink)]">Changes needed before approval</p><p className="mb-3 text-sm text-[var(--ink)]">{shop.rejectionReason||"The admin requested an update to your shop details."}</p><Link href="/owner/setup" className="inline-flex min-h-11 items-center rounded-full bg-[var(--r)] px-4 text-sm font-bold text-[var(--ink)] no-underline">Fix and resubmit</Link></div>:null}<div className="mt-5 flex flex-wrap items-center gap-3"><Link href="/owner/setup" className="inline-flex min-h-11 items-center rounded-full bg-[var(--r)] px-5 text-sm font-bold text-[var(--ink)] no-underline dashitem">Edit shop details</Link><LogoutButton className="inline-flex min-h-11 items-center rounded-full border border-[var(--owner-border)] px-5 text-sm font-semibold text-[var(--g)] transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--r)]" /></div></div>; }

function ProfilePanel({shop}) { return <div><h2 className="mb-2 text-2xl font-bold tracking-tight">Profile</h2><p className="mb-6 text-sm text-[var(--g)]/75">Account details linked to your shop.</p><dl className="grid gap-3 sm:grid-cols-2"><ProfileValue label="Name" value={shop.accountName||shop.ownerName||"Name not set"}/><ProfileValue label="Email" value={shop.accountEmail}/><ProfileValue label="Shop" value={shop.shopName}/><ProfileValue label="Account type" value="Business owner"/></dl><p className="mt-5 text-xs text-[var(--g)]/65">Account sign-in details are managed by Sahalak.</p></div>; }
function ProfileValue({label,value}) { return <div className="rounded-2xl bg-[var(--c)]/65 p-4"><dt className="mb-1 text-xs font-semibold text-[var(--g)]/60">{label}</dt><dd className="mb-0 break-words text-sm font-medium text-[var(--g)]">{value}</dd></div>; }
function ReviewsPanel() { return <div className="grid min-h-[420px] place-items-center text-center"><div><span className="mb-4 inline-grid size-16 place-items-center rounded-full bg-[var(--c)] text-2xl text-[var(--g)]" aria-hidden="true">☆</span><h2 className="mb-2 text-2xl font-bold tracking-tight">Customer reviews</h2><p className="mb-0 max-w-sm text-sm text-[var(--g)]/70">No reviews yet. Reviews open once customers can sign in.</p></div></div>; }
function PreviewPanel({shop,marketUrl}) { return <div><h2 className="mb-2 text-2xl font-bold tracking-tight">See it as customers do</h2><p className="mb-5 text-sm text-[var(--g)]/75">This preview uses the details that are currently visible on your public market page.</p>{shop.status!=="verified"?<p className="mb-4 rounded-xl bg-[var(--r)]/15 p-3 text-sm text-[var(--ink)]">Your shop is not public yet. Customers will see it after approval.</p>:null}<article className="max-w-xl overflow-hidden rounded-2xl border border-[var(--g)]/15 bg-[color-mix(in_srgb,var(--c)_55%,transparent)]">{shop.imageUrl?<Image src={shop.imageUrl} alt={`Front of ${shop.shopName}`} width={900} height={480} unoptimized className="h-56 w-full object-cover"/>:<div className="grid h-40 place-items-center bg-[var(--c)]/70 text-sm text-[var(--g)]/60">No shop photo added</div>}<div className="p-5"><StatusChip status={shop.status}/><h3 className="mb-1 mt-3 text-xl font-bold text-[var(--g)]">{shop.shopName}</h3><p className="mb-2 text-sm text-[var(--g)]/75">{shop.categories.join(" · ")||"Categories not added"}</p><p className="mb-1 text-sm text-[var(--g)]/75">{shop.address}</p>{shop.roadName?<p className="mb-4 text-sm text-[var(--g)]/65">Road: {shop.roadName}</p>:null}<ShopMapLinks shopName={shop.shopName} latitude={shop.latitude} longitude={shop.longitude}/></div></article><Link href={marketUrl} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[var(--r)] px-5 text-sm font-bold text-[#6e3817] dashitem no-underline">Open public market page</Link></div>; }
function HistoryPanel({entries}) { const labels={"shop.edited":"Shop details edited","shop.verified":"Shop approved","shop.rejected":"Shop rejected","shop.media_added":"Gallery item added","shop.media_removed":"Gallery item removed"}; return <div><h2 className="mb-2 text-2xl font-bold tracking-tight">Edit history</h2><p className="mb-6 text-sm text-[var(--g)]/75">Recent updates to your shop profile and gallery.</p>{entries.length?<ol className="m-0 list-none border-l border-[var(--g)]/25 pl-5">{entries.map((entry)=><li key={entry.id} className="relative pb-6 last:pb-0"><span className="absolute -left-[25px] top-1.5 size-2.5 rounded-full bg-[var(--r)]"/><p className="mb-1 font-semibold text-[var(--g)]">{labels[entry.action]||"Shop update"}</p><p className="mb-0 text-xs text-[var(--g)]/65">{new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date(entry.createdAt))}</p>{entry.action==="shop.edited"&&Array.isArray(entry.details?.changed)&&entry.details.changed.length?<p className="mb-0 mt-1 text-xs text-[var(--g)]/75">Changed: {entry.details.changed.join(", ")}</p>:null}{entry.action==="shop.rejected"&&entry.details?.reason?<p className="mb-0 mt-2 rounded-xl bg-[var(--r)]/15 p-3 text-sm text-[var(--ink)]">{entry.details.reason}</p>:null}</li>)}</ol>:<p className="rounded-xl bg-[var(--c)]/55 p-4 text-sm text-[var(--g)]/70">Your shop activity will appear here when there are updates.</p>}</div>; }
