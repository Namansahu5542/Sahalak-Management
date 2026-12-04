import "server-only";
import { sql } from "@/app/lib/db";

export class WorkerInboxError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerInboxError";
    this.status = status;
  }
}

export async function getWorkerInbox(userId, { limit = 100 } = {}) {
  const rowLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 100));
  const [worker] = await sql`select status from worker_profiles where user_id = ${userId} limit 1`;
  if (!worker) throw new WorkerInboxError(404, "Worker application not found.");
  if (worker.status !== "approved") throw new WorkerInboxError(403, "Only approved workers can open the inbox.");

  return sql`
    select n.id, n.created_at as notified_at,
           hr.id as request_id, hr.role, hr.workers_needed, hr.shift_date,
           hr.start_time, hr.end_time, hr.pay_inr, hr.note,
           s.shop_name, m.name as market_name, a.city,
           app.status as application_status
    from worker_notifications n
    join help_requests hr on hr.id = n.help_request_id
    join shops s on s.id = hr.shop_id and s.status = 'verified'
    join markets m on m.id = s.market_id and m.status = 'active'
    join areas a on a.id = m.area_id
    left join worker_request_applications app on app.help_request_id = hr.id and app.worker_id = n.worker_id
    where n.worker_id = ${userId}
      and hr.status = 'open'
      and hr.shift_date >= (now() at time zone 'Asia/Kolkata')::date
    order by n.created_at desc, n.id
    limit ${rowLimit}`;
}
