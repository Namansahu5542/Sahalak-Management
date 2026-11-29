// Set the centre and radius of a market's service area. Owner locations outside it are rejected.
//   node --env-file=.env.local script/set-market-area.mjs para-market 26.84670 80.94620
//   node --env-file=.env.local script/set-market-area.mjs para-market 26.84670 80.94620 1200
// Tip: in Google Maps, press and hold on the middle of the market and copy the two numbers.
import postgres from "postgres";

const [slug, latArg, lngArg, radiusArg] = process.argv.slice(2);
const lat = Number(latArg);
const lng = Number(lngArg);
const radius = radiusArg === undefined ? null : Number(radiusArg);

const valid =
  slug && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 &&
  (radius === null || (Number.isInteger(radius) && radius >= 100 && radius <= 20000));
if (!valid) {
  console.error("Usage: node --env-file=.env.local script/set-market-area.mjs <market-slug> <latitude> <longitude> [radius_m 100-20000]");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("Missing DATABASE_URL. Run with --env-file=.env.local");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, {
  ssl: process.env.DATABASE_SSL === "disable" ? false : "require",
  prepare: false,
  max: 1,
});

let exitCode = 0;
try {
  const result = await sql.begin(async (tx) => {
    const [market] = await tx`select id, name from markets where slug = ${slug} for update`;
    if (!market) return { error: `No market with slug "${slug}".` };

    const [updated] = await tx`
      update markets
      set center = st_setsrid(st_makepoint(${lng}::float8, ${lat}::float8), 4326)::geography,
          radius_m = coalesce(${radius}::int, radius_m),
          updated_at = now()
      where id = ${market.id}
      returning radius_m`;

    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (null, 'market.area_set', 'market', ${market.id}, ${tx.json({ lat, lng, radius_m: updated.radius_m, via: "script" })})`;
    return { done: `${market.name}: centre ${lat}, ${lng}, radius ${updated.radius_m} m` };
  });
  if (result.error) { console.error(result.error); exitCode = 1; } else { console.log(result.done); }
} catch (error) {
  if (error?.code === "42703") console.error("Missing columns. Run db/008-shop-location.sql first.");
  else console.error("Could not set the market area:", error?.code || error?.name);
  exitCode = 1;
} finally {
  await sql.end();
}
process.exit(exitCode);