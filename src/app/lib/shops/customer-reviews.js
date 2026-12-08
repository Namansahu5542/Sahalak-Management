import "server-only";
import { sql } from "@/app/lib/db";

export class ShopReviewError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ShopReviewError";
    this.status = status;
  }
}

/** Read public reviews only when requested from a shop page's review panel. */
export async function getPublicShopReviews({ shopId, viewerId = null, limit = 10, offset = 0 }) {
  const pageSize = Math.min(Math.max(Number(limit) || 10, 1), 30);
  const skip = Math.max(Number(offset) || 0, 0);
  const [shop] = await sql`
    select s.id
    from shops s
    join markets m on m.id = s.market_id
    where s.id = ${shopId}
      and s.status = 'verified'
      and s.location is not null
      and m.status = 'active'
    limit 1`;
  if (!shop) throw new ShopReviewError(404, "This shop is not available for reviews.");

  const [rows, [summary]] = await Promise.all([
    sql`
      select r.id, r.rating, r.review_text, r.created_at,
             (${viewerId}::uuid is not null and r.customer_id = ${viewerId}::uuid) as is_mine
      from shop_reviews r
      where r.shop_id = ${shopId}
      order by r.created_at desc, r.id desc
      limit ${pageSize + 1} offset ${skip}`,
    sql`
      select count(*)::int as count, round(avg(r.rating)::numeric, 1) as average_rating,
             coalesce(bool_or(r.customer_id = ${viewerId}::uuid), false) as viewer_has_reviewed
      from shop_reviews r
      where r.shop_id = ${shopId}`,
  ]);

  return {
    reviews: rows.slice(0, pageSize),
    hasMore: rows.length > pageSize,
    summary,
  };
}

/** Create one public review from a customer for an active, verified shop. */
export async function createShopReview({ shopId, customerId, rating, reviewText }) {
  try {
    return await sql.begin(async (tx) => {
      const [shop] = await tx`
        select s.id
        from shops s
        join markets m on m.id = s.market_id
        where s.id = ${shopId}
          and s.owner_id <> ${customerId}
          and s.status = 'verified'
          and s.location is not null
          and m.status = 'active'
        for share of s`;
      if (!shop) throw new ShopReviewError(404, "This shop is not available for reviews.");

      const [review] = await tx`
        insert into shop_reviews (shop_id, customer_id, rating, review_text)
        values (${shopId}, ${customerId}, ${rating}, ${reviewText})
        returning id, shop_id, customer_id, rating, review_text, created_at`;
      await tx`
        insert into audit_log (actor_id, action, entity, entity_id, details)
        values (${customerId}, 'shop.review_created', 'shop_review', ${review.id},
                ${tx.json({ shopId, rating })})`;
      return review;
    });
  } catch (error) {
    if (error instanceof ShopReviewError) throw error;
    if (error?.code === "23505") throw new ShopReviewError(409, "You have already reviewed this shop.");
    throw error;
  }
}

/** A customer may remove only their own review for the requested shop. */
export async function deleteShopReview({ shopId, customerId }) {
  return sql.begin(async (tx) => {
    const [review] = await tx`
      delete from shop_reviews
      where shop_id = ${shopId} and customer_id = ${customerId}
      returning id, rating`;
    if (!review) throw new ShopReviewError(404, "Your review for this shop was not found.");

    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (${customerId}, 'shop.review_deleted', 'shop_review', ${review.id},
              ${tx.json({ shopId, rating: review.rating })})`;
    return { deleted: true };
  });
}
