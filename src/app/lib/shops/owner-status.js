import "server-only";
import { sql } from "@/app/lib/db";

/** The owner's own shop and where it stands in review. Returns null when no shop has been saved yet. */
export async function getOwnerShopSummary(ownerId) {
  const [shop] = await sql`
    select s.id, s.shop_name, s.status, s.rejection_reason, s.reviewed_at, s.image_url, s.road_name,
           m.name as market_name
    from shops s
    left join markets m on m.id = s.market_id
    where s.owner_id = ${ownerId}
    limit 1`;
  return shop ?? null;
}