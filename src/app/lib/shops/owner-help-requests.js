import "server-only";
import { sql } from "@/app/lib/db";

export async function listOwnerHelpRequests(ownerId) {
  return sql`
    select hr.id, hr.role, hr.workers_needed, hr.shift_date, hr.start_time, hr.end_time,
           hr.pay_inr, hr.note,
           case when hr.status = 'open' and help_request_has_ended(hr.shift_date, hr.end_time)
             then 'expired' else hr.status end as status,
           hr.created_at,
           (select count(*)::int from worker_notifications n where n.help_request_id = hr.id) as notified_count,
           (select count(*)::int from worker_request_applications a where a.help_request_id = hr.id and a.status = 'applied') as applicants_count,
           (select count(*)::int from worker_request_applications a where a.help_request_id = hr.id and a.status = 'accepted') as accepted_count
    from help_requests hr
    join shops s on s.id = hr.shop_id
    where s.owner_id = ${ownerId}
    order by hr.created_at desc
    limit 30`;
}
