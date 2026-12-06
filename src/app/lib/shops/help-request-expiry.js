import "server-only";
import { sql } from "@/app/lib/db";

const BATCH_SIZE = 250;

/** Persist one bounded batch of open requests whose India-time end has passed. */
export async function expireHelpRequests() {
  return sql.begin(async (tx) => {
    const expired = await tx`
      with due as (
        select id
        from help_requests
        where status = 'open'
          and help_request_has_ended(shift_date, end_time)
        order by shift_date, end_time, id
        limit ${BATCH_SIZE}
        for update skip locked
      )
      update help_requests hr
      set status = 'expired'
      from due
      where hr.id = due.id and hr.status = 'open'
      returning hr.id`;

    if (expired.length > 0) {
      await tx`
        delete from worker_notifications
        where help_request_id = any(${expired.map((request) => request.id)}::uuid[])`;
    }

    return { expired: expired.length, batchSize: BATCH_SIZE };
  });
}
