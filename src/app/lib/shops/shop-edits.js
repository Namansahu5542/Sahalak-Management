import "server-only";
import { sql } from "@/app/lib/db";

/**
 * The most recent owner edit of each given shop, from the audit trail written by db/009-shop-edit-audit.sql.
 * Returns a Map: shopId -> { at, changed: string[], nameFrom, nameTo }. One query, however many shops are listed.
 */
export async function getLatestShopEdits(shopIds) {
  const edits = new Map();
  if (!Array.isArray(shopIds) || shopIds.length === 0) return edits;

  const rows = await sql`
    select distinct on (a.entity_id) a.entity_id as shop_id, a.created_at, a.details
    from audit_log a
    where a.entity = 'shop' and a.action = 'shop.edited' and a.entity_id = any(${shopIds}::uuid[])
    order by a.entity_id, a.created_at desc`;

  for (const row of rows) {
    edits.set(row.shopId, {
      at: row.createdAt,
      changed: Array.isArray(row.details?.changed) ? row.details.changed : [],
      nameFrom: row.details?.name_from ?? null,
      nameTo: row.details?.name_to ?? null,
    });
  }
  return edits;
}

/** Recent owner-visible events for exactly one shop; actor identifiers are never returned. */
export async function listShopHistory(shopId) {
  return sql`
    select id, action, details, created_at
    from audit_log
    where entity = 'shop' and entity_id = ${shopId}
      and action in ('shop.edited','shop.verified','shop.rejected','shop.media_added','shop.media_removed')
    order by created_at desc
    limit 20`;
}
