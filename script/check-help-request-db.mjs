/**
 * Checks DB state needed for POST /api/owner/help-requests.
 * Run: node --env-file=.env.local script/check-help-request-db.mjs
 */
import postgres from "postgres";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) { console.error("DATABASE_URL not set"); process.exit(1); }

const sql = postgres(DATABASE_URL, { ssl: "require", max: 1, transform: postgres.camel });

async function main() {
  // 1. Check all required tables exist
  const needed = [
    "users", "shops", "help_requests",
    "worker_profiles", "worker_preferences",
    "worker_market_preferences", "worker_work_type_preferences",
    "worker_notifications",
    "worker_email_digests", "worker_email_digest_items",
    "markets",
  ];
  const found = await sql`
    select table_name from information_schema.tables
    where table_schema = 'public' and table_name = any(${needed})
    order by table_name
  `;
  const foundNames = found.map(r => r.tableName);
  const missing = needed.filter(t => !foundNames.includes(t));
  console.log("Found tables   :", foundNames.join(", "));
  console.log("Missing tables :", missing.length ? missing.join(", ") : "(none)");

  // 2. Check help_requests columns
  const cols = await sql`
    select column_name, data_type
    from information_schema.columns
    where table_schema = 'public' and table_name = 'help_requests'
    order by ordinal_position
  `;
  console.log("\nhelp_requests columns:");
  cols.forEach(c => console.log(" ", c.columnName, "-", c.dataType));

  // 3. Find a verified owner + shop
  const owners = await sql`
    select u.id as user_id, u.email, u.role,
           s.id as shop_id, s.status as shop_status, s.market_id, s.owner_id
    from users u
    join shops s on s.owner_id = u.id
    where u.role = 'owner' and s.status = 'verified'
    limit 3
  `;
  console.log("\nVerified owners:", owners.length);
  owners.forEach(o => console.log(" ", o.email, "shop:", o.shopId, "market:", o.marketId));

  if (!owners.length) {
    console.warn("No verified owners found — endpoint will always return 403");
    return;
  }

  // 4. Try a dry-run of the full transaction (rollback at end)
  const owner = owners[0];
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());

  console.log("\nDry-run insert with owner:", owner.email, "date:", today);

  try {
    await sql.begin(async tx => {
      const [shop] = await tx`
        select id, owner_id, market_id, status from shops
        where owner_id = ${owner.userId} for update
      `;
      console.log("Shop lock OK — id:", shop?.id, "status:", shop?.status);

      const [{ count }] = await tx`
        select count(*)::int as count from help_requests
        where shop_id = ${shop.id} and status = 'open'
      `;
      console.log("Open requests count:", count);

      const [created] = await tx`
        insert into help_requests
          (shop_id, role, workers_needed, shift_date, start_time, end_time, pay_inr, note)
        values
          (${shop.id}, 'Shop assistant', 1, ${today}, '09:00', '17:00', 500, 'dry-run test')
        returning id, role, workers_needed, shift_date, start_time, end_time, pay_inr, note, status, created_at
      `;
      console.log("Insert help_request OK — id:", created.id, "status:", created.status);

      // Check worker_notifications insert
      const matched = await tx`
        insert into worker_notifications (worker_id, help_request_id)
        select wp.user_id, ${created.id}
        from worker_profiles wp
        join users u on u.id = wp.user_id and u.role = 'user'
        join worker_preferences pref on pref.user_id = wp.user_id and pref.alerts_paused = false
        join worker_market_preferences market_pref on market_pref.user_id = wp.user_id
        join worker_work_type_preferences type_pref on type_pref.user_id = wp.user_id
        where wp.status = 'approved'
          and wp.user_id <> ${shop.ownerId}
          and market_pref.market_id = ${shop.marketId}
          and type_pref.work_type = ${'Shop assistant'}
          and exists (select 1 from markets m where m.id = ${shop.marketId} and m.status = 'active')
        on conflict (worker_id, help_request_id) do nothing
        returning worker_id
      `;
      console.log("worker_notifications insert OK — notified:", matched.length);

      // Check email digest table guard
      const [tableCheck] = await tx`
        select exists (
          select 1 from information_schema.tables
          where table_schema = 'public' and table_name = 'worker_email_digests'
        ) as ready
      `;
      console.log("worker_email_digests table ready:", tableCheck.ready);

      // ROLLBACK — this is a dry run
      throw Object.assign(new Error("DRY_RUN_ROLLBACK"), { isDryRun: true });
    });
  } catch (e) {
    if (e.isDryRun) {
      console.log("\nDry run complete — transaction rolled back cleanly. Endpoint should work.");
    } else {
      console.error("\nTransaction error:", e.message);
      console.error("Code:", e.code);
      console.error("Detail:", e.detail);
    }
  }
}

main().catch(e => {
  console.error("Fatal:", e.message);
  console.error(e);
}).finally(() => sql.end());
