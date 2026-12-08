import "server-only";
import { sql } from "@/app/lib/db";
import { listShopHistory } from "@/app/lib/shops/shop-edits";

export async function getOwnerDashboard(ownerId) {
  const [shop] = await sql`
    select s.id, s.owner_id, s.owner_name, s.shop_name, s.status, s.rejection_reason, s.reviewed_at,
           s.image_url, s.owner_photo_path, s.phone, s.address, s.road_name, s.location_source,
           s.is_open, m.id as market_id, m.name as market_name, m.slug as market_slug, a.name as area_name, a.city,
           st_y(s.location::geometry) as latitude, st_x(s.location::geometry) as longitude,
           coalesce(cats.names, '{}') as categories,
           u.name as account_name, u.email as account_email
    from shops s
    left join markets m on m.id = s.market_id
    left join areas a on a.id = m.area_id
    join users u on u.id = s.owner_id
    left join lateral (
      select array_agg(c.name order by c.sort_order, c.name) as names
      from shop_categories sc join categories c on c.id = sc.category_id where sc.shop_id = s.id
    ) cats on true
    where s.owner_id = ${ownerId}
    limit 1`;
  if (!shop) return null;

  const [media, requests, events, history] = await Promise.all([
    sql`select id, kind, url, content_type, size_bytes, sort_order, created_at from shop_media where shop_id = ${shop.id} order by sort_order, created_at desc`,
    sql`select hr.id, hr.role, hr.workers_needed, hr.shift_date, hr.start_time, hr.end_time,
        hr.pay_inr, hr.note,
        case when hr.status = 'open' and help_request_has_ended(hr.shift_date, hr.end_time)
          then 'expired' else hr.status end as status,
        hr.created_at,
        (select count(*)::int from worker_notifications wn where wn.help_request_id = hr.id) as notified_count,
        (select count(*)::int from worker_request_applications wa where wa.help_request_id = hr.id and wa.status = 'applied') as applicants_count,
        (select count(*)::int from worker_request_applications wa where wa.help_request_id = hr.id and wa.status = 'accepted') as accepted_count
      from help_requests hr where hr.shop_id = ${shop.id} order by hr.created_at desc limit 30`,
    sql`select kind, count(*)::int as count from shop_events where shop_id = ${shop.id} and created_at >= now() - interval '7 days' group by kind`,
    listShopHistory(shop.id),
  ]);
  const eventCounts = Object.fromEntries(events.map((event) => [event.kind, event.count]));
  return { ...shop, media, requests, history, stats: { navigate: eventCounts.navigate || 0 } };
}

/** Public customer feedback for the authenticated owner's own shop. */
export async function getOwnerCustomerReviews(ownerId) {
  const [shop] = await sql`select id from shops where owner_id = ${ownerId} limit 1`;
  if (!shop) return { reviews: [], summary: { count: 0, averageRating: null } };

  const [reviews, [summary]] = await Promise.all([
    sql`select r.id, r.rating, r.review_text, r.created_at
        from shop_reviews r
        where r.shop_id = ${shop.id}
        order by r.created_at desc, r.id desc
        limit 100`,
    sql`select count(*)::int as count, round(avg(r.rating)::numeric, 1) as average_rating
        from shop_reviews r where r.shop_id = ${shop.id}`,
  ]);
  return { reviews, summary };
}
