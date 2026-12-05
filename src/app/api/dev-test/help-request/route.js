/**
 * DEV-ONLY: Runs a dry-run of the POST /api/owner/help-requests transaction
 * against the first verified owner found in the DB, without requiring a session.
 *
 * Returns a detailed report of which step failed.
 * DELETE THIS FILE before deploying to production.
 */
import { NextResponse } from "next/server";
import { sql } from "@/app/lib/db";

export const runtime = "nodejs";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not available in production." }, { status: 404 });
  }

  const report = [];
  const log = (msg, data) => { report.push({ msg, ...data }); console.log("[dev-test]", msg, data ?? ""); };

  try {
    // 1. Tables
    const needed = ["help_requests","worker_notifications","worker_email_digests","worker_email_digest_items","worker_market_preferences","worker_work_type_preferences","worker_preferences","worker_profiles","markets"];
    const found = await sql`select table_name from information_schema.tables where table_schema='public' and table_name=any(${needed})`;
    const foundNames = found.map(r => r.tableName);
    const missing = needed.filter(t => !foundNames.includes(t));
    log("Tables", { found: foundNames, missing });

    if (missing.length) {
      return NextResponse.json({ ok: false, step: "tables", missing, report }, { status: 500 });
    }

    // 2. Find a verified owner
    const [owner] = await sql`
      select u.id as user_id, u.email, s.id as shop_id, s.status, s.market_id, s.owner_id
      from users u join shops s on s.owner_id = u.id
      where u.role = 'owner' and s.status = 'verified' limit 1`;
    if (!owner) {
      log("No verified owner found");
      return NextResponse.json({ ok: false, step: "owner", report }, { status: 500 });
    }
    log("Owner", { email: owner.email, shopId: owner.shopId, marketId: owner.marketId });

    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

    // 3. Dry-run the transaction
    try {
      await sql.begin(async tx => {
        log("Step: lock shop");
        const [shop] = await tx`select id,owner_id,market_id,status from shops where owner_id=${owner.userId} for update`;
        log("Shop locked", { id: shop.id, status: shop.status });

        log("Step: count open requests");
        const [{ count }] = await tx`select count(*)::int as count from help_requests where shop_id=${shop.id} and status='open'`;
        log("Open count", { count });

        log("Step: insert help_request");
        const [created] = await tx`
          insert into help_requests(shop_id,role,workers_needed,shift_date,start_time,end_time,pay_inr,note)
          values(${shop.id},'Shop assistant',1,${today},'09:00','17:00',500,'dev-dry-run')
          returning id,role,workers_needed,shift_date,start_time,end_time,pay_inr,note,status,created_at`;
        log("Inserted", { id: created.id });

        log("Step: insert worker_notifications");
        const matched = await tx`
          insert into worker_notifications(worker_id,help_request_id)
          select wp.user_id,${created.id}
          from worker_profiles wp
          join users u on u.id=wp.user_id and u.role='user'
          join worker_preferences pref on pref.user_id=wp.user_id and pref.alerts_paused=false
          join worker_market_preferences mp on mp.user_id=wp.user_id
          join worker_work_type_preferences tp on tp.user_id=wp.user_id
          where wp.status='approved'
            and wp.user_id<>${shop.ownerId}
            and mp.market_id=${shop.marketId}
            and tp.work_type=${'Shop assistant'}
            and exists(select 1 from markets m where m.id=${shop.marketId} and m.status='active')
          on conflict(worker_id,help_request_id) do nothing
          returning worker_id`;
        log("Notifications inserted", { count: matched.length });

        log("Step: check email digest table");
        const [check] = await tx`select exists(select 1 from information_schema.tables where table_schema='public' and table_name='worker_email_digests') as ready`;
        log("Digest table ready", { ready: check.ready });

        if (check.ready && matched.length > 0) {
          log("Step: insert email digests");
          const [win] = await tx`select date_trunc('hour',now())+floor(extract(minute from now())/10)*interval '10 minutes' as window_start`;
          await tx`
            insert into worker_email_digests(worker_id,window_start,send_after)
            select m.worker_id,${win.windowStart},${win.windowStart}+interval '10 minutes'
            from unnest(${matched.map(r=>r.workerId)}::uuid[]) as m(worker_id)
            on conflict(worker_id,window_start) do nothing`;
          log("Digest rows inserted");
        }

        throw Object.assign(new Error("DRY_RUN_ROLLBACK"), { isDryRun: true });
      });
    } catch (e) {
      if (e.isDryRun) {
        log("Transaction rolled back cleanly (dry run)");
        return NextResponse.json({ ok: true, report });
      }
      log("Transaction error", { message: e.message, code: e.code, detail: e.detail, hint: e.hint });
      return NextResponse.json({ ok: false, step: "transaction", error: e.message, code: e.code, detail: e.detail, hint: e.hint, report }, { status: 500 });
    }
  } catch (e) {
    log("Fatal error", { message: e.message, code: e.code });
    return NextResponse.json({ ok: false, step: "fatal", error: e.message, code: e.code, report }, { status: 500 });
  }
}
