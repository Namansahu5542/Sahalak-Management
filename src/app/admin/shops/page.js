import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { NEARBY_METERS, SHOP_STATUSES, getReviewCounts, listShopsForReview } from "@/app/lib/admin/shops";
import { googleMapsDirectionsUrl, googleMapsViewUrl } from "@/app/lib/maps";
import { signOwnerPhotoUrls } from "@/app/lib/storage/private-photos";
import ShopReviewActions from "@/app/components/admin/ShopReviewActions";
import EditedBadge from "@/app/components/admin/Editedbadge";
import { getLatestShopEdits } from "@/app/lib/shops/shop-edits";

export const metadata = { title: "Review shops | Sahalak admin" };

const PAGE_SIZE = 20;
const TABS = [
  { status: "pending", label: "Pending" },
  { status: "verified", label: "Approved" },
  { status: "rejected", label: "Rejected" },
];
const badgeClass = {
  pending: "border-[#B99D73]/50 bg-[#B99D73]/15 text-[#B99D73]",
  verified: "border-[#8fd19e]/40 bg-[#8fd19e]/10 text-[#8fd19e]",
  rejected: "border-[#ffb2a8]/40 bg-[#ffb2a8]/10 text-[#ffb2a8]",
};
const linkButton = "inline-flex h-9 items-center rounded-xl border border-[#B99D73]/60 px-3 text-xs font-bold text-[#B99D73] no-underline transition hover:bg-[#B99D73]/10";
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

function sourceLabel(shop) {
  if (shop.locationSource === "owner_gps") return `Phone GPS${shop.locationAccuracyM != null ? ` (about ${Math.round(shop.locationAccuracyM)} m)` : ""}`;
  if (shop.locationSource === "owner_pasted") return "Typed or pasted by the owner";
  if (shop.locationSource === "admin") return "Set by an admin";
  return "Unknown";
}

export default function AdminShopsPage({ searchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-[#F5F3EF]/55" aria-busy="true">Loading shops…</p>}>
      <AdminShopsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminShopsContent({ searchParams }) {
  await connection();
  await requireRole(ROLES.ADMIN, { callbackUrl: "/admin/shops" });

  const params = await searchParams;
  const status = SHOP_STATUSES.includes(params?.status) ? params.status : "pending";
  const page = Math.max(1, Number.parseInt(params?.page, 10) || 1);

  const [counts, shops] = await Promise.all([
    getReviewCounts(),
    listShopsForReview({ status, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE }),
  ]);
  const hasNext = shops.length > PAGE_SIZE;
  const visible = shops.slice(0, PAGE_SIZE);

  // Private owner photos have no public URL. These links work for a few minutes and are made fresh on every page load.
  const [signedPhotos, latestEdits] = await Promise.all([
    signOwnerPhotoUrls(visible.map((shop) => shop.ownerPhotoPath)),
    getLatestShopEdits(visible.map((shop) => shop.id)), // one query for the whole page
  ]);
  const href = (nextStatus, nextPage = 1) => `/admin/shops?status=${nextStatus}${nextPage > 1 ? `&page=${nextPage}` : ""}`;

  return (
    <div>
      <h1 className="mb-1 text-3xl font-extrabold tracking-tighter">Review shops</h1>
      <p className="mb-6 max-w-3xl text-sm leading-relaxed text-[#c8c6c0]">Check that the shop exists at the pin and that both photos match. Open the location in Google Maps to look at the place. Owners see your reason if you reject.</p>

      <nav aria-label="Review status" className="mb-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link key={tab.status} href={href(tab.status)} aria-current={tab.status === status ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-xl border px-4 text-xs font-semibold no-underline transition ${tab.status === status ? "border-[#B99D73] bg-[#B99D73]/15 text-[#e0c49b]" : "border-white/15 text-[#c8c6c0] hover:border-[#B99D73] hover:text-white"}`}>
            {tab.label} <span className="ml-2 text-[#c8c6c0]">{counts[tab.status]}</span>
          </Link>
        ))}
      </nav>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-[#6C5636]/60 p-6 text-sm text-[#F5F3EF]/60">Nothing here right now.</p>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {visible.map((shop) => {
            const hasLocation = shop.latitude != null && shop.longitude != null;
            const ownerPhotoUrl = signedPhotos.get(shop.ownerPhotoPath);
            const navigateUrl = hasLocation ? googleMapsDirectionsUrl(shop.latitude, shop.longitude) : null;
            const viewUrl = hasLocation ? googleMapsViewUrl(shop.latitude, shop.longitude) : null;
            return (
              <li key={shop.id} className="rounded-2xl border border-white/10 bg-[#191a1e] p-5 sm:p-6">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <h2 className="mb-0 text-lg font-bold tracking-[-.03em]">{shop.shopName}</h2>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.12em] ${badgeClass[shop.status]}`}>{shop.status}</span>
                </div>

                <div className="mb-4 grid gap-3 sm:grid-cols-2">
                  <figure className="m-0">
                    {shop.imageUrl ? (
                      <Image src={shop.imageUrl} alt={`Shop front photo of ${shop.shopName}`} width={320} height={240} unoptimized className="h-40 w-full rounded-xl border border-[#B99D73]/30 object-cover" />
                    ) : (
                      <div className="grid h-40 w-full place-items-center rounded-xl border border-dashed border-[#6C5636] text-xs text-[#F5F3EF]/40">No shop photo</div>
                    )}
                    <figcaption className="mt-2 text-xs text-[#c8c6c0]">Shop front (public)</figcaption>
                  </figure>
                  <figure className="m-0">
                    {ownerPhotoUrl ? (
                      <Image src={ownerPhotoUrl} alt={`Owner of ${shop.shopName} at the shop (private)`} width={320} height={240} unoptimized className="h-40 w-full rounded-xl border border-[#B99D73]/30 object-cover" />
                    ) : (
                      <div className="grid h-40 w-full place-items-center rounded-xl border border-dashed border-[#6C5636] px-3 text-center text-xs text-[#F5F3EF]/40">{shop.ownerPhotoPath ? "Photo link unavailable. Reload the page." : "No owner photo"}</div>
                    )}
                    <figcaption className="mt-2 text-xs text-[#c8c6c0]">Owner at the shop (private, admin only)</figcaption>
                  </figure>
                </div>

                <dl className="m-0 grid gap-x-6 gap-y-2 text-sm text-[#dedcd7] sm:grid-cols-2">
                  <div><dt className="inline text-[#aaa8a2]">Owner: </dt><dd className="inline">{shop.ownerName || "—"} · {shop.ownerEmail}</dd></div>
                  <div><dt className="inline text-[#aaa8a2]">Phone: </dt><dd className="inline">{shop.phone}</dd></div>
                  <div><dt className="inline text-[#aaa8a2]">Market: </dt><dd className="inline">{shop.marketName ? `${shop.marketName} · ${shop.areaName}` : "Not chosen"}</dd></div>
                  <div><dt className="inline text-[#aaa8a2]">Road: </dt><dd className="inline">{shop.roadName || "—"}</dd></div>
                  <div className="sm:col-span-2"><dt className="inline text-[#aaa8a2]">Address: </dt><dd className="inline">{shop.address}</dd></div>
                  <div className="sm:col-span-2"><dt className="inline text-[#aaa8a2]">Sells: </dt><dd className="inline">{shop.categories.length ? shop.categories.join(", ") : "—"}</dd></div>
                  <div className="sm:col-span-2">
                    <dt className="inline text-[#aaa8a2]">Location: </dt>
                    <dd className="inline">{hasLocation ? `${shop.latitude.toFixed(6)}, ${shop.longitude.toFixed(6)} · ${sourceLabel(shop)}` : "Not provided"}</dd>
                  </div>
                  <div className="sm:col-span-2"><dt className="inline text-[#aaa8a2]">Last updated: </dt><dd className="inline">{dateFormat.format(shop.updatedAt)}</dd></div>
                </dl>

                {shop.nearbyShops.length > 0 ? (
                  <p className="mb-0 mt-3 rounded-xl border border-[#B99D73]/40 bg-[#B99D73]/10 p-3 text-xs text-[#B99D73]">Check for a duplicate: another shop is within {NEARBY_METERS} m of this pin ({shop.nearbyShops.slice(0, 3).join(", ")}).</p>
                ) : null}

                <EditedBadge edit={latestEdits.get(shop.id)} reviewedAt={shop.reviewedAt} status={shop.status} />

                {hasLocation ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={navigateUrl} target="_blank" rel="noopener noreferrer" className={linkButton}>Navigate ↗</a>
                    <a href={viewUrl} target="_blank" rel="noopener noreferrer" className={linkButton}>View on map ↗</a>
                  </div>
                ) : null}

                {shop.status === "rejected" && shop.rejectionReason ? (
                  <p className="mb-0 mt-3 rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]">Reason given: {shop.rejectionReason}</p>
                ) : null}

                <ShopReviewActions shopId={shop.id} status={shop.status} updatedAt={shop.updatedAt.toISOString()} canApprove={Boolean(shop.marketId) && hasLocation && Boolean(shop.ownerPhotoPath) && Boolean(shop.imageUrl)} />
              </li>
            );
          })}
        </ul>
      )}

      {page > 1 || hasNext ? (
        <div className="mt-6 flex items-center justify-between text-xs">
          {page > 1 ? <Link href={href(status, page - 1)} className="text-[#B99D73]">← Newer</Link> : <span />}
          {hasNext ? <Link href={href(status, page + 1)} className="text-[#B99D73]">Older →</Link> : <span />}
        </div>
      ) : null}
    </div>
  );
}
