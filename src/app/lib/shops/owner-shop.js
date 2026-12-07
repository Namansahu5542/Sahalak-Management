import "server-only";
import { sql } from "@/app/lib/db";

/**
 * Re-review rule for a shop that is already saved. A save goes back to the admin queue only when the owner
 * changes the shop's market, its location (moves the pin by more than this distance) or its categories.
 * Everything else (name, phone, address, road, photos) is saved without a new review.
 * The distance allows for a few metres of GPS drift when the owner re-captures the same spot.
 */
export const LOCATION_REVIEW_THRESHOLD_M = 10;

/** An error the owner can fix. The route turns it into a JSON response. */
export class ShopFormError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message);
    this.name = "ShopFormError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export const WORKER_ACCOUNT_MESSAGE =
  "This account has a worker profile. An owner cannot also be a worker, so register your shop with a different account.";

/**
 * Status of this account's worker profile when it blocks shop setup, otherwise null.
 * Pending, approved and suspended profiles block it. A rejected application does not: that person is not a worker.
 * `client` is `sql`, or `tx` inside a transaction.
 */
export async function getWorkerBlockStatus(client, userId) {
  const [row] = await client`
    select status from worker_profiles
    where user_id = ${userId} and status in ('pending', 'approved', 'suspended')`;
  return row?.status ?? null;
}

/** Owners cannot be workers. Only a FIRST shop save is blocked; an account that already owns a shop keeps editing it. */
export async function assertNotWorker(client, userId) {
  if (await getWorkerBlockStatus(client, userId)) throw new ShopFormError(409, WORKER_ACCOUNT_MESSAGE);
}

/**
 * Checks that the market and categories exist and that the pin is inside the market's service area.
 * `client` is `sql` for a quick pre-check, or `tx` inside the transaction.
 */
export async function assertShopSelection(client, { marketId, categoryIds, location }) {
  const uniqueCategoryIds = [...new Set(categoryIds)];

  const [market] = await client`
    select m.id, m.name, m.radius_m,
           case when m.center is null then null
                else st_distance(m.center, st_setsrid(st_makepoint(${location.lng}::float8, ${location.lat}::float8), 4326)::geography)
           end as distance_m
    from markets m
    where m.id = ${marketId} and m.status in ('draft', 'active')`;

  if (!market) throw new ShopFormError(400, "Choose a market.", { marketId: "Choose a market from the list." });

  // No centre configured yet: skip the area check (the admin still reviews the pin).
  if (market.distanceM !== null && market.distanceM > market.radiusM) {
    const km = (market.distanceM / 1000).toFixed(1);
    throw new ShopFormError(400, "The location is outside the market area.", {
      location: `This location is about ${km} km from ${market.name}. Check the coordinates, or choose the right market.`,
    });
  }

  const found = await client`select id from categories where id = any(${uniqueCategoryIds}::uuid[])`;
  if (found.length !== uniqueCategoryIds.length) {
    throw new ShopFormError(400, "Review the categories.", { categoryIds: "Choose valid categories." });
  }
}

/** The owner's saved shop, shaped for pre-filling the edit form. Returns null when there is none yet. */
export async function getOwnerShopForEdit(ownerId) {
  const [shop] = await sql`
    select s.id, s.shop_name, s.status, s.market_id, s.phone, s.address, s.road_name, s.image_url,
           st_y(s.location::geometry) as lat, st_x(s.location::geometry) as lng,
           coalesce((select array_agg(sc.category_id::text) from shop_categories sc where sc.shop_id = s.id), '{}') as category_ids
    from shops s
    where s.owner_id = ${ownerId}
    limit 1`;
  return shop ?? null;
}

/**
 * Atomically promotes the owner and saves the shop, its location, photos and categories.
 * A first save is always "pending". When the shop already exists it goes back to "pending" only if the
 * market, the location or the categories changed, or if it was not approved yet (pending or rejected shops stay
 * in the admin queue). Any other edit keeps the current status.
 * `image` and `ownerPhoto` are null when the owner kept the existing photo.
 * Returns the paths of the photos that were replaced so the caller can delete them.
 */
export async function saveOwnerShop({ user, data, image, ownerPhoto }) {
  const { shopName, address, roadName, phone, marketId, location, locationSource, locationAccuracy } = data;
  const categoryIds = [...new Set(data.categoryIds)];
  const source = locationSource === "gps" ? "owner_gps" : "owner_pasted";
  const accuracy = source === "owner_gps" && Number.isFinite(locationAccuracy) ? locationAccuracy : null;

  return sql.begin(async (tx) => {
    await assertShopSelection(tx, { marketId, categoryIds, location });

    // Lock this owner's current shop so two tabs cannot save at the same time.
    const [previous] = await tx`
      select s.id, s.status, s.market_id, s.image_path, s.owner_photo_path,
             case when s.location is null then null
                  else st_distance(s.location, st_setsrid(st_makepoint(${location.lng}::float8, ${location.lat}::float8), 4326)::geography)
             end as moved_m,
             coalesce((select array_agg(sc.category_id::text) from shop_categories sc where sc.shop_id = s.id), '{}') as category_ids
      from shops s
      where s.owner_id = ${user.id}
      for update of s`;

    // The worker row is read in the same transaction that promotes the user, so a worker application that is
    // approved a moment earlier cannot slip past the route's quick pre-check.
    // Lock the user row first. submitWorkerApplication takes a shared lock on the same row, so a worker application
    // and a first shop save for one account run one after the other and the second one sees the first.
    if (!previous) {
      await tx`select id from users where id = ${user.id} for update`;
      await assertNotWorker(tx, user.id);
    }

    const sameCategories = previous
      && previous.categoryIds.length === categoryIds.length
      && categoryIds.every((id) => previous.categoryIds.includes(id));
    const locationMoved = previous && (previous.movedM === null || previous.movedM > LOCATION_REVIEW_THRESHOLD_M);
    const needsReview = !previous
      || previous.status !== "verified"
      || previous.marketId !== marketId
      || locationMoved
      || !sameCategories;

    await tx`
      update users
      set role = 'owner', owner_activated_at = coalesce(owner_activated_at, now())
      where id = ${user.id}`;

    // Older shops may still hold a stall claim. Owners no longer choose stalls, and a claim ties the shop to
    // its market, so release it before the market can change.
    if (previous) await tx`delete from shop_stalls where shop_id = ${previous.id}`;

    let shop;

    if (previous) {
      // Existing shop: a plain UPDATE. (An INSERT ... ON CONFLICT would fail here, because Postgres checks the
      // NOT NULL photo columns on the proposed row before it looks at the conflict, and a kept photo is null.)
      // A photo the owner did not replace keeps its current value through coalesce.
      [shop] = await tx`
        update shops set
          owner_name = ${user.name || ""},
          shop_name = ${shopName},
          address = ${address},
          road_name = ${roadName ?? null},
          phone = ${phone},
          market_id = ${marketId},
          location = st_setsrid(st_makepoint(${location.lng}::float8, ${location.lat}::float8), 4326)::geography,
          location_source = ${source},
          location_accuracy_m = ${accuracy},
          location_recorded_at = now(),
          image_url = coalesce(${image?.url ?? null}, image_url),
          image_path = coalesce(${image?.path ?? null}, image_path),
          image_content_type = coalesce(${image?.contentType ?? null}, image_content_type),
          image_file_name = coalesce(${image?.fileName ?? null}, image_file_name),
          image_size = coalesce(${image?.size ?? null}, image_size),
          owner_photo_path = coalesce(${ownerPhoto?.path ?? null}, owner_photo_path),
          owner_photo_content_type = coalesce(${ownerPhoto?.contentType ?? null}, owner_photo_content_type),
          owner_photo_size = coalesce(${ownerPhoto?.size ?? null}, owner_photo_size),
          status = case when ${needsReview} then 'pending' else status end,
          updated_at = now()
        where id = ${previous.id}
        returning id, status`;
    } else {
      // First save: both photos are required by the schema, so none of these are null.
      [shop] = await tx`
        insert into shops (
          owner_id, owner_name, shop_name, address, road_name, phone, market_id,
          location, location_source, location_accuracy_m, location_recorded_at,
          image_url, image_path, image_content_type, image_file_name, image_size,
          owner_photo_path, owner_photo_content_type, owner_photo_size, updated_at
        )
        values (
          ${user.id}, ${user.name || ""}, ${shopName}, ${address}, ${roadName ?? null}, ${phone}, ${marketId},
          st_setsrid(st_makepoint(${location.lng}::float8, ${location.lat}::float8), 4326)::geography,
          ${source}, ${accuracy}, now(),
          ${image.url}, ${image.path}, ${image.contentType}, ${image.fileName}, ${image.size},
          ${ownerPhoto.path}, ${ownerPhoto.contentType}, ${ownerPhoto.size}, now()
        )
        returning id, status`;
    }

    await tx`delete from shop_categories where shop_id = ${shop.id}`;
    await tx`insert into shop_categories (shop_id, category_id) select ${shop.id}, unnest(${categoryIds}::uuid[])`;

    return {
      shopId: shop.id,
      status: shop.status,
      sentForReview: needsReview,
      previousImagePath: image ? previous?.imagePath ?? null : null,
      previousOwnerPhotoPath: ownerPhoto ? previous?.ownerPhotoPath ?? null : null,
    };
  });
}