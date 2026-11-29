import "server-only";
import { sql } from "@/app/lib/db";

/** An error the owner can fix. The route turns it into a JSON response. */
export class ShopFormError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message);
    this.name = "ShopFormError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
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

/**
 * Atomically promotes the owner and saves the shop, its location, both photos and categories.
 * Every save goes back to "pending": the admin must re-check the location and the photos.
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
      select s.id, s.image_path, s.owner_photo_path
      from shops s
      where s.owner_id = ${user.id}
      for update of s`;

    await tx`
      update users
      set role = 'owner', owner_activated_at = coalesce(owner_activated_at, now())
      where id = ${user.id}`;

    // Older shops may still hold a stall claim. Owners no longer choose stalls, and a claim ties the shop to
    // its market, so release it before the market can change.
    if (previous) await tx`delete from shop_stalls where shop_id = ${previous.id}`;

    const [shop] = await tx`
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
      on conflict (owner_id) do update set
        owner_name = excluded.owner_name,
        shop_name = excluded.shop_name,
        address = excluded.address,
        road_name = excluded.road_name,
        phone = excluded.phone,
        market_id = excluded.market_id,
        location = excluded.location,
        location_source = excluded.location_source,
        location_accuracy_m = excluded.location_accuracy_m,
        location_recorded_at = excluded.location_recorded_at,
        image_url = excluded.image_url,
        image_path = excluded.image_path,
        image_content_type = excluded.image_content_type,
        image_file_name = excluded.image_file_name,
        image_size = excluded.image_size,
        owner_photo_path = excluded.owner_photo_path,
        owner_photo_content_type = excluded.owner_photo_content_type,
        owner_photo_size = excluded.owner_photo_size,
        status = 'pending',
        updated_at = now()
      returning id, status`;

    await tx`delete from shop_categories where shop_id = ${shop.id}`;
    await tx`insert into shop_categories (shop_id, category_id) select ${shop.id}, unnest(${categoryIds}::uuid[])`;

    return {
      shopId: shop.id,
      status: shop.status,
      previousImagePath: previous?.imagePath ?? null,
      previousOwnerPhotoPath: previous?.ownerPhotoPath ?? null,
    };
  });
}