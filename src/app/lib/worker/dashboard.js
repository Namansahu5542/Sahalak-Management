import "server-only";
import { sql } from "@/app/lib/db";
import { getWorkerApplications } from "@/app/lib/worker/applications";
import { getWorkerInbox } from "@/app/lib/worker/inbox";

export class WorkerDashboardError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerDashboardError";
    this.status = status;
  }
}

/** Small, server-only overview for the signed-in approved worker. */
export async function getWorkerDashboard(userId) {
  const [requests, applications, [preferences]] = await Promise.all([
    getWorkerInbox(userId, { limit: 3 }),
    getWorkerApplications(userId, { limit: 3 }),
    sql`
      select wp.status,
             coalesce((
               select array_agg(m.name order by m.name)
               from worker_market_preferences market_pref
               join markets m on m.id = market_pref.market_id and m.status = 'active'
               where market_pref.user_id = wp.user_id
             ), '{}'::text[]) as markets,
             coalesce((
               select array_agg(work_type order by work_type)
               from worker_work_type_preferences
               where user_id = wp.user_id
             ), '{}'::text[]) as work_types,
             coalesce((
               select alerts_paused from worker_preferences where user_id = wp.user_id
             ), false) as alerts_paused,
             (
               select count(*)::int
               from worker_notifications n
               join help_requests hr on hr.id = n.help_request_id
               join shops s on s.id = hr.shop_id and s.status = 'verified'
               join markets m on m.id = s.market_id and m.status = 'active'
               where n.worker_id = wp.user_id
                 and hr.status = 'open'
                 and hr.shift_date >= (now() at time zone 'Asia/Kolkata')::date
             ) as matching_request_count,
             (
               select count(*)::int
               from worker_request_applications a
               where a.worker_id = wp.user_id
             ) as application_count
      from worker_profiles wp
      join users u on u.id = wp.user_id and u.role = 'user'
      where wp.user_id = ${userId}
      limit 1`,
  ]);

  if (!preferences) throw new WorkerDashboardError(404, "Worker application not found.");
  if (preferences.status !== "approved") {
    throw new WorkerDashboardError(403, "Only approved workers can open the worker dashboard.");
  }

  return { requests, applications, preferences };
}
