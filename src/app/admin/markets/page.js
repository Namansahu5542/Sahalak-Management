import { Suspense } from "react";
import { connection } from "next/server";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { listMarketsForAdmin } from "@/app/lib/admin/shops";
import MarketStatusButtons from "@/app/components/admin/MarketStatusButtons";
import CreateMarketForm from "@/app/components/admin/CreateMarketForm";

export const metadata = { title: "Markets | Sahalak admin" };

const badgeClass = {
  draft: "border-[#B99D73]/50 bg-[#B99D73]/15 text-[#B99D73]",
  active: "border-[#8fd19e]/40 bg-[#8fd19e]/10 text-[#8fd19e]",
  archived: "border-[#F5F3EF]/25 bg-[#F5F3EF]/5 text-[#F5F3EF]/60",
};

export default function AdminMarketsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[#F5F3EF]/55" aria-busy="true">Loading markets…</p>}>
      <AdminMarketsContent />
    </Suspense>
  );
}

async function AdminMarketsContent() {
  await connection();
  await requireRole(ROLES.ADMIN, { callbackUrl: "/admin/markets" });
  const markets = await listMarketsForAdmin();

  return (
    <div>
      <h1 className="mb-1 text-3xl font-extrabold tracking-tighter">Markets</h1>
      <p className="mb-6 max-w-3xl text-sm leading-relaxed text-[#c8c6c0]">Owners can register in a draft market. Customers only see a market once you make it live.</p>
      <CreateMarketForm />
      {markets.length === 0 ? <p className="rounded-2xl border border-[#6C5636]/50 p-5 text-sm text-[#F5F3EF]/60">No markets have been created yet.</p> : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {markets.map((market) => (
            <li key={market.id} className="rounded-2xl border border-white/10 bg-[#191a1e] p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h2 className="mb-0 text-lg font-bold tracking-[-.03em]">{market.name}</h2>
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.12em] ${badgeClass[market.status]}`}>{market.status}</span>
              </div>
              <p className="mb-3 text-sm text-[#aaa8a2]">{market.areaName}, {market.city} · /markets/{market.slug}</p>
              <p className="mb-5 text-sm text-[#dedcd7]">{market.stallCount} stalls · {market.pendingCount} shops pending · {market.verifiedCount} approved</p>
              <MarketStatusButtons marketId={market.id} status={market.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
