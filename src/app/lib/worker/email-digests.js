import "server-only";
import { sql } from "@/app/lib/db";
import { WORKER_MAX_AGE, WORKER_MIN_AGE } from "@/app/lib/validation/age";
import { sendMail, emailConfigured } from "@/app/lib/email/send-mail";
const MAX_DAILY_DIGESTS = 10;
const MAX_ATTEMPTS = 6;
const RETRY_MINUTES = [1, 5, 15, 45, 120, 240];
const BATCH_SIZE = 10;
const SAFE_ERROR_TEXT = "Worker email delivery failed.";

export async function enqueueWorkerEmailDigests(tx, workerIds, helpRequestId) {
  const uniqueWorkerIds = [...new Set(workerIds)];
  if (uniqueWorkerIds.length === 0) return;

  // Guard: skip silently if migration 018 has not been applied yet.
  const [tableCheck] = await tx`
    select exists (
      select 1 from information_schema.tables
      where table_schema = 'public'
        and table_name = 'worker_email_digests'
    ) as ready`;
  if (!tableCheck.ready) {
    console.warn("enqueueWorkerEmailDigests: worker_email_digests table not found — apply db/018-worker-email-digests.sql to enable email notifications");
    return;
  }

  const [window] = await tx`
    select date_trunc('hour', now())
      + floor(extract(minute from now()) / 10) * interval '10 minutes' as window_start`;

  await tx`
    insert into worker_email_digests (worker_id, window_start, send_after)
    select matched.worker_id,
           ${window.windowStart}::timestamptz,
           ${window.windowStart}::timestamptz + interval '10 minutes'
    from unnest(${uniqueWorkerIds}::uuid[]) as matched(worker_id)
    on conflict (worker_id, window_start) do nothing`;

  await tx`
    insert into worker_email_digest_items (digest_id, worker_id, help_request_id)
    select d.id, d.worker_id, ${helpRequestId}::uuid
    from worker_email_digests d
    join unnest(${uniqueWorkerIds}::uuid[]) as matched(worker_id) on matched.worker_id = d.worker_id
    where d.window_start = ${window.windowStart}::timestamptz and d.status = 'pending'
    on conflict (digest_id, help_request_id) do nothing`;
}

async function claimDigests() {
  return sql.begin(async (tx) => {
    await tx`
      delete from worker_email_digests
      where status in ('sent', 'failed', 'rate_limited', 'suppressed')
        and updated_at < now() - interval '90 days'`;

    // Recover work abandoned by a process crash. The provider idempotency key is
    // stable across retries, so a timed-out send cannot generate a duplicate.
    await tx`
      update worker_email_digests
      set status = case when attempt_count >= ${MAX_ATTEMPTS} then 'failed' else 'failed' end,
          processing_started_at = null,
          next_attempt_at = now(),
          last_error = 'Previous delivery attempt did not finish.',
          payload = case when attempt_count >= ${MAX_ATTEMPTS} then null else payload end,
          updated_at = now()
      where status = 'processing'
        and processing_started_at < now() - interval '15 minutes'`;

    const workers = await tx`
      select wp.user_id
      from worker_profiles wp
      join users u on u.id = wp.user_id and u.role = 'user' and u.email_verified_at is not null
      join worker_preferences pref on pref.user_id = wp.user_id and pref.alerts_paused = false
      where wp.status = 'approved'
        and date_part('year', age((now() at time zone 'Asia/Kolkata')::date, wp.date_of_birth)) between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE}
        and exists (
          select 1 from worker_email_digests d
          where d.worker_id = wp.user_id
            and d.status in ('pending', 'failed')
            and d.send_after <= now() - interval '30 seconds'
            and d.next_attempt_at <= now()
            and d.attempt_count < ${MAX_ATTEMPTS}
        )
      order by (
        select min(d.send_after) from worker_email_digests d
        where d.worker_id = wp.user_id and d.status in ('pending', 'failed')
          and d.send_after <= now() - interval '30 seconds' and d.next_attempt_at <= now()
      ), wp.user_id
      limit ${BATCH_SIZE}
      for update of wp skip locked`;

    const claimed = [];
    for (const worker of workers) {
      const [daily] = await tx`
        select count(*)::int as sent_count
        from worker_email_digests
        where worker_id = ${worker.userId}
          and status = 'sent'
          and sent_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC'`;

      if (daily.sentCount >= MAX_DAILY_DIGESTS) {
        await tx`
          update worker_email_digests
          set status = 'rate_limited', payload = null, processing_started_at = null,
              last_error = 'Daily worker email digest limit reached.', updated_at = now()
          where worker_id = ${worker.userId}
            and status in ('pending', 'failed')
            and send_after <= now() - interval '30 seconds'
            and next_attempt_at <= now()`;
        continue;
      }

      // One active digest per worker prevents concurrent jobs from passing the
      // daily cap together or sending older windows out of order.
      const [inProgress] = await tx`
        select id from worker_email_digests
        where worker_id = ${worker.userId} and status = 'processing'
        limit 1`;
      if (inProgress) continue;

      const [digest] = await tx`
        select id from worker_email_digests
        where worker_id = ${worker.userId}
          and status in ('pending', 'failed')
          and send_after <= now() - interval '30 seconds'
          and next_attempt_at <= now()
          and attempt_count < ${MAX_ATTEMPTS}
        order by send_after, id
        limit 1
        for update skip locked`;
      if (!digest) continue;

      const [updated] = await tx`
        update worker_email_digests
        set status = 'processing', attempt_count = attempt_count + 1,
            processing_started_at = now(), updated_at = now()
        where id = ${digest.id} and status in ('pending', 'failed')
        returning id, worker_id, attempt_count, payload`;
      if (updated) claimed.push(updated);
    }
    return claimed;
  });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

async function buildPayload(digest) {
  const [worker] = await sql`
    select u.email, u.name
    from worker_profiles wp
    join users u on u.id = wp.user_id and u.role = 'user' and u.email_verified_at is not null
    join worker_preferences pref on pref.user_id = wp.user_id and pref.alerts_paused = false
    where wp.user_id = ${digest.workerId} and wp.status = 'approved'
      and date_part('year', age((now() at time zone 'Asia/Kolkata')::date, wp.date_of_birth)) between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE}
    limit 1`;
  if (!worker) return null;

  const requests = await sql`
    select hr.id, hr.role, hr.shift_date, hr.start_time, hr.end_time, hr.pay_inr,
           count(*) over ()::int as total_request_count,
           s.shop_name, m.name as market_name, ar.city
    from worker_email_digest_items di
    join worker_notifications n on n.worker_id = di.worker_id and n.help_request_id = di.help_request_id
    join help_requests hr on hr.id = di.help_request_id and hr.status = 'open'
      and not help_request_has_ended(hr.shift_date, hr.end_time)
    join shops s on s.id = hr.shop_id and s.status = 'verified'
    join markets m on m.id = s.market_id and m.status = 'active'
    join areas ar on ar.id = m.area_id
    where di.digest_id = ${digest.id} and di.worker_id = ${digest.workerId}
    order by hr.shift_date, hr.start_time, s.shop_name
    limit 25`;
  if (requests.length === 0) return null;

  const appBaseUrl = process.env.APP_BASE_URL;
  // const emailFrom = process.env.EMAIL_FROM;
  // if (!appBaseUrl || !emailFrom) throw new Error("Worker email sender configuration is incomplete.");
  if (!appBaseUrl) throw new Error("Worker email sender configuration is incomplete.");
  const appUrl = new URL(appBaseUrl);
  if (!["http:", "https:"].includes(appUrl.protocol)) throw new Error("APP_BASE_URL must use HTTP or HTTPS.");

  const inboxUrl = new URL("/worker/inbox", appUrl).toString();
  const greeting = worker.name ? `Hello ${worker.name},` : "Hello,";
  const totalRequestCount = requests[0].totalRequestCount;
  const moreRequestsNote = totalRequestCount > requests.length
    ? `\nAnd ${totalRequestCount - requests.length} more matching requests are in your worker inbox.`
    : "";
  const lines = requests.map((request) =>
    `${request.role} at ${request.shopName} (${request.marketName}, ${request.city}) — ${String(request.shiftDate).slice(0, 10)}, ${String(request.startTime).slice(0, 5)}–${String(request.endTime).slice(0, 5)}, ₹${request.payInr} per worker`
  );
  const htmlItems = requests.map((request) => `<li style="margin:0 0 14px"><strong>${escapeHtml(request.role)}</strong> at ${escapeHtml(request.shopName)}<br>${escapeHtml(request.marketName)}, ${escapeHtml(request.city)}<br>${escapeHtml(String(request.shiftDate).slice(0, 10))} · ${escapeHtml(String(request.startTime).slice(0, 5))}–${escapeHtml(String(request.endTime).slice(0, 5))} · ₹${escapeHtml(request.payInr)} per worker</li>`).join("");

  return {

    to: [worker.email],
    subject: requests.length === 1 ? "A new Sahalak shift matches your preferences" : `${requests.length} Sahalak shifts match your preferences`,
    text: `${greeting}\n\nThese open requests match your saved markets and work types:\n\n${lines.join("\n")}${moreRequestsNote}\n\nView your worker inbox: ${inboxUrl}\n\nPause matching alerts in your worker preferences if you no longer want these emails.`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#171717"><p>${escapeHtml(greeting)}</p><p>These open requests match your saved markets and work types:</p><ul>${htmlItems}</ul>${totalRequestCount > requests.length ? `<p>And ${totalRequestCount - requests.length} more matching requests are in your worker inbox.</p>` : ""}<p><a href="${escapeHtml(inboxUrl)}" style="display:inline-block;background:#A31C1B;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none">Open worker inbox</a></p><p style="font-size:12px;color:#555">Pause matching alerts in your worker preferences if you no longer want these emails.</p></div>`,
  };
}

async function updateDigest(digestId, fields) {
  const { status, providerId = null, payload = null, error = null, nextAttemptAt = null } = fields;
  const replacePayload = Object.hasOwn(fields, "payload");
  await sql`
    update worker_email_digests
    set status = ${status}, provider_id = ${providerId},
        sent_at = case when ${status} = 'sent' then now() else null end,
        payload = case when ${replacePayload} then ${payload === null ? null : JSON.stringify(payload)}::jsonb else payload end,
        next_attempt_at = coalesce(${nextAttemptAt}, next_attempt_at),
        processing_started_at = null,
        last_error = ${error}, updated_at = now()
    where id = ${digestId}`;
}

async function deliverDigest(digest) {
  // const resendKey = process.env.RESEND_API_KEY;
  // if (!resendKey) {
  //   await updateDigest(digest.id, { status: "failed", error: "RESEND_API_KEY is not configured.", nextAttemptAt: new Date(Date.now() + 5 * 60_000) });
  //   return "failed";
  // }
  if (!emailConfigured()) {
    await updateDigest(digest.id, { status: "failed", error: "Email sending is not configured.", nextAttemptAt: new Date(Date.now() + 5 * 60_000) });
    return "failed";
  }
  try {
    const [eligible] = await sql`
      select exists (
        select 1 from worker_profiles wp
        join users u on u.id = wp.user_id and u.role = 'user' and u.email_verified_at is not null
        join worker_preferences pref on pref.user_id = wp.user_id and pref.alerts_paused = false
        where wp.user_id = ${digest.workerId} and wp.status = 'approved'
          and date_part('year', age((now() at time zone 'Asia/Kolkata')::date, wp.date_of_birth)) between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE}
      ) as can_receive`;
    if (!eligible.canReceive) {
      await updateDigest(digest.id, { status: "suppressed", payload: null, error: "Worker is no longer eligible for alerts." });
      return "suppressed";
    }

    let payload = digest.payload;
    if (!payload) payload = await buildPayload(digest);
    if (!payload) {
      await updateDigest(digest.id, { status: "suppressed", error: "No eligible open requests or active worker preference." });
      return "suppressed";
    }

    // Persist the exact body before the provider call. Retries reuse this body
    // and its stable provider idempotency key after ambiguous network failures.
   

    // const response = await fetch("https://api.resend.com/emails", {
    //   method: "POST",
    //   headers: {
    //     Authorization: `Bearer ${resendKey}`,
    //     "Content-Type": "application/json",
    //     "Idempotency-Key": `worker-digest/${digest.id}`,
    //   },
    //   body: JSON.stringify(payload),
    //   cache: "no-store",
    //   signal: AbortSignal.timeout(12_000),
    // });




    if (!digest.payload) {
      await sql`update worker_email_digests set payload = ${JSON.stringify(payload)}::jsonb, updated_at = now() where id = ${digest.id} and status = 'processing'`;
    }

    const result = await sendMail({
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    await updateDigest(digest.id, { status: "sent", providerId: result?.id ?? null, payload: null });
    return "sent";
  } catch (error) {
    const attempts = Number(digest.attemptCount) || 1;
    const retryable = error?.retryable !== false;
    const canRetry = retryable && attempts < MAX_ATTEMPTS;
    const retryMinutes = RETRY_MINUTES[Math.min(attempts - 1, RETRY_MINUTES.length - 1)];
    await updateDigest(digest.id, {
      status: "failed",
      error: error?.code === "ETIMEDOUT" || error?.name === "TimeoutError" ? "Email provider request timed out." : SAFE_ERROR_TEXT,
      nextAttemptAt: canRetry ? new Date(Date.now() + retryMinutes * 60_000) : new Date("9999-12-31T23:59:59.999Z"),
      ...(canRetry ? {} : { payload: null }),
    });
    return "failed";
  }
}

export async function dispatchWorkerEmailDigests() {
  const claimed = await claimDigests();
  const outcomes = [];
  for (const digest of claimed) outcomes.push(await deliverDigest(digest));
  return {
    claimed: claimed.length,
    sent: outcomes.filter((status) => status === "sent").length,
    suppressed: outcomes.filter((status) => status === "suppressed").length,
    failed: outcomes.filter((status) => status === "failed").length,
  };
}
