import "server-only";
import { sql } from "@/app/lib/db";

/** An error the admin can understand and act on. Routes turn it into a JSON response. */
export class AdminActionError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "AdminActionError";
    this.status = status;
  }
}

// Another shop closer than this to the same pin is flagged for the admin.
export const NEARBY_METERS = 10;

export const SHOP_STATUSES = ["pending", "verified", "rejected"];
export const MARKET_STATUSES = ["draft", "active", "archived"];

export async function getReviewCounts() {
  const rows = await sql`select status, count(*)::int as count from shops group by status`;
  return { pending: 0, verified: 0, rejected: 0, ...Object.fromEntries(rows.map((row) => [row.status, row.count])) };
}

/** Shops in one review state, with everything an admin needs to decide. The pending queue is oldest-first. */
export async function listShopsForReview({ status, limit = 20, offset = 0 }) {
  const pageSize = Math.min(Math.max(Number(limit) || 20, 1), 50);
  const skip = Math.max(Number(offset) || 0, 0);
  const order = status === "pending" ? sql`s.updated_at asc` : sql`s.updated_at desc`;

  return sql`
    select s.id, s.shop_name, s.address, s.road_name, s.phone, s.image_url, s.status, s.rejection_reason,
           s.reviewed_at, s.created_at, s.updated_at, s.market_id,
           st_y(s.location::geometry) as latitude, st_x(s.location::geometry) as longitude,
           s.location_source, s.location_accuracy_m, s.owner_photo_path,
           u.name as owner_name, u.email as owner_email,
           m.name as market_name, a.name as area_name,
           coalesce(near.names, '{}') as nearby_shops,
           coalesce(cats.names, '{}') as categories
    from shops s
    join users u on u.id = s.owner_id
    left join markets m on m.id = s.market_id
    left join areas a on a.id = m.area_id
    left join lateral (
      select array_agg(o.shop_name order by o.shop_name) as names
      from shops o
      where s.location is not null and o.id <> s.id and o.location is not null
        and st_dwithin(o.location, s.location, ${NEARBY_METERS})
    ) near on true
    left join lateral (
      select array_agg(c.name order by c.sort_order, c.name) as names
      from shop_categories sc join categories c on c.id = sc.category_id
      where sc.shop_id = s.id
    ) cats on true
    where s.status = ${status}
    order by ${order}
    limit ${pageSize} offset ${skip}`;
}

/**
 * Approve or reject one shop. Two guards stop an admin acting on a stale screen:
 *  - expectedStatus: someone else already reviewed it
 *  - expectedUpdatedAt: the owner edited it after this admin opened the page
 * The status change and the audit entry are written together or not at all.
 */
export async function reviewShop({ adminId, shopId, decision, reason, expectedStatus, expectedUpdatedAt }) {
  const target = decision === "approve" ? "verified" : "rejected";
  const cleanReason = (reason || "").trim();
  if (target === "rejected" && cleanReason.length < 5) {
    throw new AdminActionError(400, "Give the owner a reason (at least 5 characters).");
  }

  return sql.begin(async (tx) => {
    const [shop] = await tx`
      select s.id, s.status, s.market_id,
             date_trunc('milliseconds', s.updated_at) = ${expectedUpdatedAt}::timestamptz as fresh,
             (s.location is not null) as has_location,
             (s.owner_photo_path is not null) as has_owner_photo,
             (s.image_path is not null) as has_public_photo
      from shops s
      where s.id = ${shopId}
      for update of s`;

    if (!shop) throw new AdminActionError(404, "This shop no longer exists.");
    if (shop.status !== expectedStatus) throw new AdminActionError(409, "Someone else already reviewed this shop. Reload the page.");
    if (!shop.fresh) throw new AdminActionError(409, "The owner changed this shop after you opened it. Reload and review it again.");
    if (shop.status === target) throw new AdminActionError(409, `This shop is already ${target}.`);
    if (target === "verified" && (!shop.marketId || !shop.hasLocation || !shop.hasOwnerPhoto || !shop.hasPublicPhoto)) {
      throw new AdminActionError(400, "A shop needs a market, a location and both photos before it can be approved.");
    }

    await tx`
      update shops
      set status = ${target}, reviewed_by = ${adminId}, reviewed_at = now(),
          rejection_reason = ${target === "rejected" ? cleanReason : null}
      where id = ${shopId}`;

    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (${adminId}, ${`shop.${target}`}, 'shop', ${shopId},
              ${tx.json({ from: shop.status, to: target, reason: target === "rejected" ? cleanReason : null })})`;

    return { status: target };
  });
}

export async function listMarketsForAdmin() {
  return sql`
    select m.id, m.name, m.slug, m.status, a.name as area_name, a.city,
           (select count(*) from stalls s where s.market_id = m.id)::int as stall_count,
           (select count(*) from shops sh where sh.market_id = m.id and sh.status = 'verified')::int as verified_count,
           (select count(*) from shops sh where sh.market_id = m.id and sh.status = 'pending')::int as pending_count
    from markets m
    join areas a on a.id = m.area_id
    order by a.city, a.name, m.name`;
}

/** Create a draft market and its area atomically, and record who created it. */
export async function createMarket({ adminId, city, areaName, marketName }) {
  const areaSlug = `${slugify(city)}-${slugify(areaName)}`;
  const marketSlug = `${areaSlug}-${slugify(marketName)}`;
  if (!areaSlug || !marketSlug) throw new AdminActionError(400, "Use names with letters or numbers to create a market URL.");

  try {
    return await sql.begin(async (tx) => {
      const [area] = await tx`
        insert into areas (city, name, slug)
        values (${city}, ${areaName}, ${areaSlug})
        on conflict (city, name) do update set name = excluded.name
        returning id`;
      const [market] = await tx`
        insert into markets (area_id, name, slug, status)
        values (${area.id}, ${marketName}, ${marketSlug}, 'draft')
        returning id, slug`;
      await tx`
        insert into audit_log (actor_id, action, entity, entity_id, details)
        values (${adminId}, 'market.created', 'market', ${market.id},
                ${tx.json({ name: marketName, city, areaName, slug: market.slug, status: 'draft' })})`;
      return market;
    });
  } catch (error) {
    if (error instanceof AdminActionError) throw error;
    if (error?.code === "23505") throw new AdminActionError(409, "A market or area with this generated URL already exists. Choose a different name.");
    throw error;
  }
}

function slugify(value) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Move a market between draft, active and archived, with an audit entry. */
export async function setMarketStatus({ adminId, marketId, status }) {
  return sql.begin(async (tx) => {
    const [market] = await tx`
      select m.id, m.status, (select count(*) from stalls s where s.market_id = m.id)::int as stall_count
      from markets m
      where m.id = ${marketId}
      for update of m`;

    if (!market) throw new AdminActionError(404, "This market no longer exists.");
    if (market.status === status) throw new AdminActionError(409, `This market is already ${status}.`);
    if (status === "active" && market.stallCount === 0) {
      throw new AdminActionError(400, "Add stalls to this market before making it live.");
    }

    await tx`update markets set status = ${status}, updated_at = now() where id = ${marketId}`;
    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (${adminId}, 'market.status', 'market', ${marketId}, ${tx.json({ from: market.status, to: status })})`;

    return { status };
  });
}
