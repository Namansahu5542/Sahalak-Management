/**
 * Tests POST /api/owner/help-requests end-to-end by:
 * 1. Verifying migration 018 tables exist
 * 2. Finding a verified owner to test with
 * 3. Reporting DB state so a manual browser test can be targeted
 *
 * Run: node --env-file=.env.local script/test-help-request.mjs
 */
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, {
  ssl: "require",
  max: 1,
  transform: postgres.camel,
});

async function main() {
  // 1. Check migration 018 tables
  const tables = await sql`
    select table_name from information_schema.tables
    where table_schema = 'public'
      and table_name in (
        'help_requests',
        'worker_notifications',
        'worker_email_digests',
        'worker_email_digest_items'
      )
    order by table_name
  `;
  const tableNames = tables.map((r) => r.tableName);
  console.log("Present tables:", tableNames.join(", ") || "(none)");

  const missing = ["help_requests","worker_notifications","worker_email_digests","worker_email_digest_items"]
    .filter((t) => !tableNames.includes(t));
  if (missing.length) {
    console.error("MISSING tables:", missing.join(", "));
    console.error("Apply the corresponding migrations before retesting.");
  } else {
    console.log("All required tables exist.");
  }

  // 2. Find verified owners
  const owners = await sql`
    select u.id, u.email, u.name, s.id as shop_id, s.status, s.market_id,
           s.shop_name
    from users u
    join shops s on s.owner_id = u.id
    where u.role = 'owner' and s.status = 'verified'
    limit 5
  `;
  if (!owners.length) {
    console.warn("No verified-shop owners found. The endpoint will return 403 for any owner without a verified shop.");
  } else {
    console.log("\nVerified owners (can POST help requests):");
    for (const o of owners) {
      console.log(`  ${o.email}  shop="${o.shopName}"  market_id=${o.marketId}`);
    }
  }

  // 3. Count open help requests per verified shop
  if (owners.length) {
    const shopIds = owners.map((o) => o.shopId);
    const counts = await sql`
      select shop_id, count(*)::int as open_count
      from help_requests
      where shop_id = any(${shopIds}) and status = 'open'
      group by shop_id
    `;
    console.log("\nOpen help request counts:", JSON.stringify(counts));
  }

  // 4. Report today's date in IST (needed for valid shiftDate)
  const [today] = await sql`
    select to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as today
  `;
  console.log("\nToday in IST:", today.today);
  console.log("\nUse this payload for a manual test (replace session cookie):");
  console.log(JSON.stringify({
    role: "Shop assistant",
    workersNeeded: 1,
    shiftDate: today.today,
    startTime: "09:00",
    endTime: "17:00",
    payInr: 500,
    note: "Test request",
  }, null, 2));
}

main().catch(console.error).finally(() => sql.end());
