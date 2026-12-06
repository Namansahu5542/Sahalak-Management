import "server-only";
import { sql } from "@/app/lib/db";

export class WorkerRequestApplicationError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerRequestApplicationError";
    this.status = status;
  }
}

function normalizeRow(row) {
  return {
    id: row.id,
    requestId: row.requestId,
    workerId: row.workerId,
    status: row.status,
    appliedAt: row.appliedAt,
    decidedAt: row.decidedAt,
    decidedBy: row.decidedBy,
    fullName: row.fullName,
  };
}

export async function getWorkerApplications(workerId, { limit = 100 } = {}) {
  const rowLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 100));
  const rows = await sql`
    select a.id, a.help_request_id as request_id, a.worker_id, a.status, a.applied_at,
           a.decided_at, hr.role, hr.shift_date, hr.start_time, hr.end_time, hr.pay_inr,
           case when hr.status = 'open' and help_request_has_ended(hr.shift_date, hr.end_time)
             then 'expired' else hr.status end as request_status,
           s.shop_name, m.name as market_name, ar.city
    from worker_request_applications a
    join help_requests hr on hr.id = a.help_request_id
    join shops s on s.id = hr.shop_id
    join markets m on m.id = s.market_id
    join areas ar on ar.id = m.area_id
    where a.worker_id = ${workerId}
    order by a.updated_at desc, a.id desc
    limit ${rowLimit}`;
  return rows;
}

export async function applyToHelpRequest(workerId, requestId) {
  return sql.begin(async (tx) => {
    const [request] = await tx`
      select hr.id, hr.status, hr.role, hr.shift_date, hr.end_time,
             help_request_has_ended(hr.shift_date, hr.end_time) as ended,
             s.owner_id, s.market_id
      from help_requests hr join shops s on s.id = hr.shop_id
      join markets m on m.id = s.market_id and m.status = 'active'
      where hr.id = ${requestId} and s.status = 'verified'
      for update of hr`;
    if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
    if (request.ownerId === workerId) throw new WorkerRequestApplicationError(403, "You cannot apply to your own shop's request.");
    if (request.status !== "open" || request.ended) {
      throw new WorkerRequestApplicationError(409, "This request is no longer open.");
    }

    const [worker] = await tx`
      select wp.status from worker_profiles wp
      join users u on u.id = wp.user_id and u.role = 'user'
      where wp.user_id = ${workerId} for update of wp`;
    if (!worker || worker.status !== "approved") {
      throw new WorkerRequestApplicationError(403, "Only approved workers can apply to requests.");
    }

    const [preferences] = await tx`
      select exists (select 1 from worker_market_preferences where user_id = ${workerId} and market_id = ${request.marketId}) as market_match,
             exists (select 1 from worker_work_type_preferences where user_id = ${workerId} and work_type = ${request.role}) as type_match`;
    if (!preferences.marketMatch || !preferences.typeMatch) {
      throw new WorkerRequestApplicationError(403, "This request does not match your saved markets and work types.");
    }

    const [existing] = await tx`select id, status from worker_request_applications where help_request_id = ${requestId} and worker_id = ${workerId} for update`;
    if (existing && existing.status !== "withdrawn") throw new WorkerRequestApplicationError(409, "You already applied to this request.");
    if (existing) {
      const [updated] = await tx`
        update worker_request_applications set status = 'applied', applied_at = now(), updated_at = now(), decided_by = null, decided_at = null
        where id = ${existing.id} returning id, status, applied_at`;
      return updated;
    }
    const [created] = await tx`
      insert into worker_request_applications (help_request_id, worker_id)
      values (${requestId}, ${workerId}) returning id, status, applied_at`;
    return created;
  });
}

export async function withdrawHelpRequestApplication(workerId, requestId) {
  const [row] = await sql`
    update worker_request_applications a set status = 'withdrawn', updated_at = now()
    from help_requests hr, worker_profiles wp
    where a.help_request_id = hr.id and a.worker_id = wp.user_id
      and a.help_request_id = ${requestId} and a.worker_id = ${workerId}
      and a.status = 'applied' and wp.status = 'approved'
      and hr.status = 'open' and not help_request_has_ended(hr.shift_date, hr.end_time)
    returning a.id, a.status`;
  if (!row) throw new WorkerRequestApplicationError(409, "This application can no longer be withdrawn.");
  return row;
}

export async function getOwnerRequestApplications(ownerId, requestId) {
  const [request] = await sql`
    select hr.id, hr.workers_needed,
           case when hr.status = 'open' and help_request_has_ended(hr.shift_date, hr.end_time)
             then 'expired' else hr.status end as status,
           hr.role, hr.shift_date, hr.start_time, hr.end_time, hr.pay_inr,
           s.shop_name, m.name as market_name
    from help_requests hr join shops s on s.id = hr.shop_id join markets m on m.id = s.market_id
    where hr.id = ${requestId} and s.owner_id = ${ownerId}`;
  if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
  const applications = await sql`
    select a.id, a.worker_id, a.status, a.applied_at, a.decided_at, u.name as full_name
    from worker_request_applications a join users u on u.id = a.worker_id
    where a.help_request_id = ${requestId}
    order by case a.status when 'applied' then 0 when 'accepted' then 1 when 'declined' then 2 else 3 end, a.applied_at`;
  return { request, applications: applications.map(normalizeRow) };
}

export async function decideOwnerRequestApplication(ownerId, requestId, applicationId, decision) {
  return sql.begin(async (tx) => {
    const [request] = await tx`
      select hr.id, hr.workers_needed, hr.status,
             help_request_has_ended(hr.shift_date, hr.end_time) as ended
      from help_requests hr join shops s on s.id = hr.shop_id
      where hr.id = ${requestId} and s.owner_id = ${ownerId}
      for update of hr`;
    if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
    if (request.status !== "open" || request.ended) throw new WorkerRequestApplicationError(409, "This request is no longer open for decisions.");

    const [application] = await tx`
      select a.id, a.worker_id, a.status, wp.status as worker_status, u.role
      from worker_request_applications a
      join worker_profiles wp on wp.user_id = a.worker_id
      join users u on u.id = a.worker_id
      where a.id = ${applicationId} and a.help_request_id = ${requestId}
      for update of a, wp`;
    if (!application) throw new WorkerRequestApplicationError(404, "Application not found.");
    if (application.status !== "applied") throw new WorkerRequestApplicationError(409, "This application has already been decided or withdrawn.");
    if (decision === "accepted") {
      if (application.workerStatus !== "approved" || application.role !== "user") {
        throw new WorkerRequestApplicationError(409, "This worker is no longer eligible.");
      }
      const [{ count }] = await tx`
        select count(*)::int as count from worker_request_applications
        where help_request_id = ${requestId} and status = 'accepted'`;
      if (count >= request.workersNeeded) throw new WorkerRequestApplicationError(409, "All positions for this request are filled.");
    }

    const [updated] = await tx`
      update worker_request_applications
      set status = ${decision}, updated_at = now(), decided_at = now(), decided_by = ${ownerId}
      where id = ${applicationId} and status = 'applied'
      returning id, status`;
    if (!updated) throw new WorkerRequestApplicationError(409, "This application changed. Refresh and try again.");

    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (${ownerId}, ${`worker_application.${decision}`}, 'worker_request_application', ${applicationId}, ${JSON.stringify({ requestId, workerId: application.workerId })}::jsonb)`;

    if (decision === "accepted") {
      const [{ count }] = await tx`
        select count(*)::int as count from worker_request_applications
        where help_request_id = ${requestId} and status = 'accepted'`;
      if (count >= request.workersNeeded) {
        await tx`update help_requests set status = 'filled' where id = ${requestId} and status = 'open'`;
        const noLongerNeeded = await tx`
          update worker_request_applications
          set status = 'declined', updated_at = now(), decided_at = now(), decided_by = ${ownerId}
          where help_request_id = ${requestId} and status = 'applied'
          returning id, worker_id`;
        for (const pending of noLongerNeeded) {
          await tx`
            insert into audit_log (actor_id, action, entity, entity_id, details)
            values (${ownerId}, 'worker_application.not_selected', 'worker_request_application', ${pending.id}, ${JSON.stringify({ requestId, workerId: pending.workerId, reason: "request_filled" })}::jsonb)`;
        }
        await tx`delete from worker_notifications where help_request_id = ${requestId}`;
      }
    }
    return updated;
  });
}
