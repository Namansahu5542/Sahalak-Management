import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { SHOP_STATUSES, getReviewCounts, listShopsForReview } from "@/app/lib/admin/shops";
import ShopReviewActions from "@/app/components/admin/ShopReviewActions";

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
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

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
    const href = (nextStatus, nextPage = 1) => `/admin/shops?status=${nextStatus}${nextPage > 1 ? `&page=${nextPage}` : ""}`;

    return (
        <div>
            <h1 className="mb-1 text-3xl font-extrabold tracking-tighter">Review shops</h1>
            <p className="mb-6 text-sm text-[#F5F3EF]/55">Approve a shop only when the photo, market and stall look right. Owners see your reason if you reject.</p>

            <nav aria-label="Review status" className="mb-6 flex flex-wrap gap-2">
                {TABS.map((tab) => (
                    <Link key={tab.status} href={href(tab.status)} aria-current={tab.status === status ? "page" : undefined}
                        className={`rounded-full border px-4 py-2 text-xs font-semibold no-underline transition ${tab.status === status ? "border-[#B99D73] bg-[#B99D73]/20 text-[#B99D73]" : "border-[#6C5636] text-[#F5F3EF]/70 hover:border-[#B99D73]"}`}>
                        {tab.label} <span className="ml-1 text-[#F5F3EF]/50">{counts[tab.status]}</span>
                    </Link>
                ))}
            </nav>

            {visible.length === 0 ? (
                <p className="rounded-2xl border border-[#6C5636]/60 p-6 text-sm text-[#F5F3EF]/60">Nothing here right now.</p>
            ) : (
                <ul className="m-0 grid list-none gap-4 p-0">
                    {visible.map((shop) => (
                        <li key={shop.id} className="rounded-2xl border border-[#B99D73]/25 bg-[#6C5636]/10 p-4 sm:p-5">
                            <div className="flex flex-col gap-4 sm:flex-row">
                                {shop.imageUrl ? (
                                    <Image src={shop.imageUrl} alt={`Photo of ${shop.shopName}`} width={160} height={128} unoptimized className="h-32 w-full shrink-0 rounded-xl border border-[#B99D73]/30 object-cover sm:w-40" />
                                ) : (
                                    <div className="grid h-32 w-full shrink-0 place-items-center rounded-xl border border-dashed border-[#6C5636] text-xs text-[#F5F3EF]/40 sm:w-40">No photo</div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <div className="mb-1 flex flex-wrap items-center gap-2">
                                        <h2 className="mb-0 text-lg font-bold tracking-[-.03em]">{shop.shopName}</h2>
                                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.12em] ${badgeClass[shop.status]}`}>{shop.status}</span>
                                    </div>
                                    <dl className="m-0 grid gap-x-6 gap-y-1 text-xs text-[#F5F3EF]/70 sm:grid-cols-2">
                                        <div><dt className="inline text-[#F5F3EF]/45">Owner: </dt><dd className="inline">{shop.ownerName || "—"} · {shop.ownerEmail}</dd></div>
                                        <div><dt className="inline text-[#F5F3EF]/45">Phone: </dt><dd className="inline">{shop.phone}</dd></div>
                                        <div><dt className="inline text-[#F5F3EF]/45">Market: </dt><dd className="inline">{shop.marketName ? `${shop.marketName} · ${shop.areaName}` : "Not chosen"}</dd></div>
                                        <div><dt className="inline text-[#F5F3EF]/45">Stall: </dt><dd className="inline">{shop.locations.length ? shop.locations.join("; ") : "Not chosen"}</dd></div>
                                        <div className="sm:col-span-2"><dt className="inline text-[#F5F3EF]/45">Address: </dt><dd className="inline">{shop.address}</dd></div>
                                        <div className="sm:col-span-2"><dt className="inline text-[#F5F3EF]/45">Sells: </dt><dd className="inline">{shop.categories.length ? shop.categories.join(", ") : "—"}</dd></div>
                                        <div className="sm:col-span-2"><dt className="inline text-[#F5F3EF]/45">Last updated: </dt><dd className="inline">{dateFormat.format(shop.updatedAt)}</dd></div>
                                    </dl>
                                    {shop.status === "rejected" && shop.rejectionReason ? (
                                        <p className="mb-0 mt-3 rounded-xl border border-[#ffb2a8]/25 bg-[#ffb2a8]/10 p-3 text-xs text-[#ffc4bc]">Reason given: {shop.rejectionReason}</p>
                                    ) : null}
                                    <ShopReviewActions shopId={shop.id} status={shop.status} updatedAt={shop.updatedAt.toISOString()} canApprove={Boolean(shop.marketId) && shop.locations.length > 0} />
                                </div>
                            </div>
                        </li>
                    ))}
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