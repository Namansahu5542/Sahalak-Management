import "server-only";
import { sql } from "@/app/lib/db";
import { ageOnDate, WORKER_MAX_AGE, WORKER_MIN_AGE } from "@/app/lib/validation/age";

export class WorkerInboxError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerInboxError";
    this.status = status;
  }
}

export async function getWorkerInbox(userId, { limit = 100, includeOwnerPhone = false, activeOnly = false } = {}) {
  const rowLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 100));
  const [worker] = await sql`
    select status, to_char(date_of_birth, 'YYYY-MM-DD') as date_of_birth
    from worker_profiles where user_id = ${userId} limit 1`;
  if (!worker) throw new WorkerInboxError(404, "Worker application not found.");
  if (worker.status !== "approved") throw new WorkerInboxError(403, "Only approved workers can open the inbox.");
  if (!worker.dateOfBirth) throw new WorkerInboxError(428, "Add your date of birth on the worker activation page to restore inbox access.");
  const age = ageOnDate(worker.dateOfBirth);
  if (age === null || age < WORKER_MIN_AGE || age > WORKER_MAX_AGE) {
    throw new WorkerInboxError(403, `Worker inbox access requires an age between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE}. Contact support if your date of birth is incorrect.`);
  }

  return sql`
    with inbox_sources as (
      select n.help_request_id as request_id, n.created_at as at, true as is_notification
      from worker_notifications n
      where n.worker_id = ${userId}
      union all
      select a.help_request_id as request_id, a.applied_at as at, false as is_notification
      from worker_request_applications a
      where a.worker_id = ${userId}
        and a.status in ('applied', 'accepted', 'declined')
    ),
    -- One row per request. A request the worker was notified about AND applied to appears in both sources
    -- with different timestamps, so a plain UNION kept both rows and the same request showed up twice.
    -- Order by when the worker was notified, falling back to when they applied.
    inbox_requests as (
      select request_id,
             coalesce(max(at) filter (where is_notification), max(at)) as notified_at
      from inbox_sources
      group by request_id
    )
    select hr.id as request_id, inbox_requests.notified_at,
           hr.role, hr.workers_needed, hr.shift_date,
           hr.start_time, hr.end_time, hr.pay_inr, hr.note,
           s.shop_name, m.name as market_name, a.city,
           case when ${includeOwnerPhone}::boolean then s.phone else null end as owner_phone,
           app.status as application_status,
           case when hr.status = 'open' and help_request_has_ended(hr.shift_date, hr.end_time)
             then 'expired' else hr.status end as request_status,
           help_request_has_ended(hr.shift_date, hr.end_time) as request_ended
    from inbox_requests
    join help_requests hr on hr.id = inbox_requests.request_id
    join shops s on s.id = hr.shop_id and s.status = 'verified'
    join markets m on m.id = s.market_id and m.status = 'active'
    join areas a on a.id = m.area_id
    left join worker_request_applications app on app.help_request_id = hr.id and app.worker_id = ${userId}
    where ((hr.status = 'open' and not help_request_has_ended(hr.shift_date, hr.end_time))
       or app.status in ('applied', 'accepted', 'declined'))
      and (not ${activeOnly}::boolean or not help_request_has_ended(hr.shift_date, hr.end_time))
    order by inbox_requests.notified_at desc nulls last, hr.id
    limit ${rowLimit}`;
}
