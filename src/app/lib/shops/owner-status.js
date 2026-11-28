import "server-only";
import { sql } from "@/app/lib/db";

/** The owner's own shop and where it stands in review. Returns null when no shop has been saved yet. */
export async function getOwnerShopSummary(ownerId) {
  const [shop] = await sql`
    select s.id, s.shop_name, s.status, s.rejection_reason, s.reviewed_at, s.image_url,
           m.name as market_name,
           coalesce(loc.locations, '{}') as locations
    from shops s
    left join markets m on m.id = s.market_id
    left join lateral (
      select array_agg(concat_ws(', ', z.name, l.name, 'Stall ' || st.stall_no) order by l.sort_order, st.stall_no) as locations
      from shop_stalls ss
      join stalls st on st.id = ss.stall_id
      join lanes l on l.id = st.lane_id
      left join zones z on z.id = l.zone_id
      where ss.shop_id = s.id
    ) loc on true
    where s.owner_id = ${ownerId}
    limit 1`;
  return shop ?? null;
}