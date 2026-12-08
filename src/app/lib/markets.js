import "server-only";
import { sql } from "@/app/lib/db";

// Result columns arrive in camelCase (areaName, laneName, ...): the db client converts them.

/** Markets people can see. Pass includeDraft for the owner form, where owners may register in a market before it goes live. */
export async function getMarkets({ includeDraft = false } = {}) {
  return sql`
    select m.id, m.name, m.slug, m.status, a.name as area_name, a.city
    from markets m
    join areas a on a.id = m.area_id
    where m.status = 'active' or (${includeDraft}::boolean and m.status = 'draft')
    order by a.city, a.name, m.name`;
}

export async function getMarketBySlug(slug, { includeDraft = false } = {}) {
  const [market] = await sql`
    select m.id, m.name, m.slug, m.status, a.name as area_name, a.city
    from markets m
    join areas a on a.id = m.area_id
    where m.slug = ${slug}
      and (m.status = 'active' or (${includeDraft}::boolean and m.status = 'draft'))
    limit 1`;
  return market ?? null;
}

export async function getCategories() {
  return sql`select id, parent_id, name, slug from categories order by sort_order, name`;
}

// Escape LIKE wildcards so a search for "100%" matches the text, not everything.
const likePattern = (text) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

/**
 * Verified shops of a market, for the public market page. Only shops that have a confirmed location are listed.
 * Public shop-gallery media is included; private owner verification data and phone numbers are deliberately excluded.
 */
export async function listMarketShops({ marketId, q = null, categorySlug = null, customerId = null, limit = 24, offset = 0 }) {
  const query = q?.trim() || null;
  const pageSize = Math.min(Math.max(Number(limit) || 24, 1), 50);
  const skip = Math.max(Number(offset) || 0, 0);

  return sql`
    select s.id, s.shop_name, s.image_url, s.address, s.road_name,
           st_y(s.location::geometry) as latitude, st_x(s.location::geometry) as longitude,
           coalesce(cats.names, '{}') as categories,
           coalesce(media.items, '[]'::json) as media,
           coalesce(review_summary.count, 0) as review_count,
           review_summary.average_rating,
           coalesce(${customerId}::uuid is not null and exists (
             select 1 from shop_reviews own_review
             where own_review.shop_id = s.id and own_review.customer_id = ${customerId}::uuid
           ), false) as has_reviewed
    from shops s
    left join lateral (
      select array_agg(c.name order by c.sort_order, c.name) as names
      from shop_categories sc join categories c on c.id = sc.category_id
      where sc.shop_id = s.id
    ) cats on true
    left join lateral (
      select json_agg(
        json_build_object('id', sm.id, 'kind', sm.kind, 'url', sm.url, 'contentType', sm.content_type)
        order by sm.sort_order, sm.created_at desc, sm.id
      ) as items
      from shop_media sm
      where sm.shop_id = s.id
    ) media on true
    left join lateral (
      select count(*)::int as count, round(avg(r.rating)::numeric, 1) as average_rating
      from shop_reviews r
      where r.shop_id = s.id
    ) review_summary on true
    where s.market_id = ${marketId}
      and s.status = 'verified'
      and s.location is not null
      and (${query}::text is null
           or s.shop_name ilike ${query ? likePattern(query) : null}::text
           or similarity(s.shop_name, ${query}::text) > 0.3)
      and (${categorySlug}::text is null or exists (
            select 1 from shop_categories sc2 join categories c2 on c2.id = sc2.category_id
            where sc2.shop_id = s.id and c2.slug = ${categorySlug}::text))
    order by s.shop_name
    limit ${pageSize} offset ${skip}`;
}
