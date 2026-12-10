import "server-only";
import { sql } from "../db/index.js";
import { sendMail, emailConfigured } from "@/app/lib/email/send-mail";
import { deliverWorkerAcceptanceEmail } from "./acceptance-email.mjs";
import { ageOnDate, WORKER_MAX_AGE, WORKER_MIN_AGE } from "@/app/lib/validation/age";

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
    phone: row.phone,
    requestEnded: row.requestEnded,
    shiftCompleted: row.shiftCompleted,
    completionAt: row.completionAt,
    review: row.reviewId ? {
      id: row.reviewId,
      rating: row.reviewRating,
      feedback: row.reviewFeedback,
      createdAt: row.reviewCreatedAt,
      updatedAt: row.reviewUpdatedAt,
    } : null,
    reviews: row.reviews || [],
  };
}

export async function getWorkerApplications(workerId, { limit = 100, activeOnly = false, executor = sql } = {}) {
  const rowLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 100));
  const rows = await executor`
    select a.id, a.help_request_id as request_id, a.worker_id, a.status, a.applied_at,
           a.decided_at, hr.role, hr.shift_date, hr.start_time, hr.end_time, hr.pay_inr,
           case when hr.status = 'open' and help_request_has_ended(hr.shift_date, hr.end_time)
             then 'expired' else hr.status end as request_status,
           help_request_has_ended(hr.shift_date, hr.end_time) as request_ended,
           s.shop_name, m.name as market_name, ar.city,
           r.id as review_id, r.rating as review_rating, r.feedback as review_feedback,
           r.created_at as review_created_at, r.updated_at as review_updated_at
    from worker_request_applications a
    join help_requests hr on hr.id = a.help_request_id
    join shops s on s.id = hr.shop_id
    join markets m on m.id = s.market_id
    join areas ar on ar.id = m.area_id
    left join worker_request_completions c on c.help_request_id = a.help_request_id and c.worker_id = a.worker_id
    left join worker_reviews r on r.completion_id = c.id
    where a.worker_id = ${workerId}
      and (not ${activeOnly}::boolean or not help_request_has_ended(hr.shift_date, hr.end_time))
    order by a.updated_at desc, a.id desc
    limit ${rowLimit}`;
  return rows;
}

export async function applyToHelpRequest(workerId, requestId) {
  return sql.begin(async (tx) => {
    const [request] = await tx`
      select hr.id, hr.status, hr.role, hr.shift_date, hr.end_time,
             help_request_has_ended(hr.shift_date, hr.end_time) as ended,
             s.owner_id, s.market_id, s.status as shop_status,
             exists (
               select 1 from markets m
               where m.id = s.market_id and m.status = 'active'
             ) as market_active
      from help_requests hr join shops s on s.id = hr.shop_id
      where hr.id = ${requestId}
      for update of hr`;
    if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
    if (request.ownerId === workerId) throw new WorkerRequestApplicationError(403, "You cannot apply to your own shop's request.");
    if (request.status !== "open" || request.ended) {
      throw new WorkerRequestApplicationError(409, "This request is no longer open.");
    }
    if (request.shopStatus !== "verified" || !request.marketActive) {
      throw new WorkerRequestApplicationError(409, "This shop is no longer accepting worker applications.");
    }

    const [worker] = await tx`
      select wp.status, to_char(wp.date_of_birth, 'YYYY-MM-DD') as date_of_birth from worker_profiles wp
      join users u on u.id = wp.user_id and u.role = 'user'
      where wp.user_id = ${workerId} for update of wp`;
    if (!worker || worker.status !== "approved") {
      throw new WorkerRequestApplicationError(403, "Only approved workers can apply to requests.");
    }
    if (!worker.dateOfBirth) {
      throw new WorkerRequestApplicationError(428, "Add your date of birth on the worker activation page before applying.");
    }
    const age = ageOnDate(worker.dateOfBirth);
    if (age === null || age < WORKER_MIN_AGE || age > WORKER_MAX_AGE) {
      throw new WorkerRequestApplicationError(403, `Worker applications require an age between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE}.`);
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
  const result = await sql.begin(async (tx) => {
    const [request] = await tx`
      select hr.id, hr.role, hr.shift_date, hr.start_time, hr.status as request_status,
             help_request_has_ended(hr.shift_date, hr.end_time) as ended,
             s.owner_id, owner.email as owner_email, owner.name as owner_name
      from help_requests hr join shops s on s.id = hr.shop_id
      left join users owner on owner.id = s.owner_id and owner.email_verified_at is not null
      where hr.id = ${requestId}
      for update of hr`;
    if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
    if (request.ended) throw new WorkerRequestApplicationError(409, "This request has already ended.");
    if (request.requestStatus !== "open" && request.requestStatus !== "filled") {
      throw new WorkerRequestApplicationError(409, "This request is no longer accepting changes.");
    }
    const [application] = await tx`
      select a.id, a.status, wp.full_name as worker_name
      from worker_request_applications a
      join worker_profiles wp on wp.user_id = a.worker_id
      where a.help_request_id = ${requestId} and a.worker_id = ${workerId}
      for update of a`;
    if (!application || application.status !== "applied" && application.status !== "accepted") {
      throw new WorkerRequestApplicationError(409, "This application can no longer be withdrawn.");
    }
    if (request.requestStatus === "filled" && application.status !== "accepted") {
      throw new WorkerRequestApplicationError(409, "This request is no longer accepting changes.");
    }
    if (application.status === "applied" && request.requestStatus !== "open") {
      throw new WorkerRequestApplicationError(409, "This request is no longer accepting changes.");
    }
    const [worker] = await tx`select status from worker_profiles where user_id = ${workerId} for update`;
    if (worker?.status !== "approved") throw new WorkerRequestApplicationError(403, "Only approved workers can withdraw.");
    const [updated] = await tx`
      update worker_request_applications set status = 'withdrawn', updated_at = now()
      where id = ${application.id} and status = ${application.status}
      returning id, status, worker_id`;
    if (!updated) throw new WorkerRequestApplicationError(409, "This application changed. Refresh and try again.");
    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (${workerId}, 'worker_application.withdrawn', 'worker_request_application', ${updated.id}, ${JSON.stringify({ requestId, ownerId: request.ownerId, previousStatus: application.status })}::jsonb)`;
    return { row: { id: updated.id, status: updated.status }, notice: { ...request, workerName: application.workerName } };
  });

  const ownerNotified = await sendOwnerWithdrawalEmail(result.notice, workerId, requestId);
  return { ...result.row, ownerNotified };
}

async function sendOwnerWithdrawalEmail(application, workerId, requestId) {
  if (!emailConfigured() || !application.ownerEmail) return false;
  try {
    await sendMail({
      to: application.ownerEmail,
      subject: "A worker withdrew from your help request",
      text: `${application.workerName || "A worker"} withdrew their application for ${application.role} on ${String(application.shiftDate).slice(0, 10)} at ${String(application.startTime).slice(0, 5)}. Your request remains ${application.requestStatus}. Review the request in your Sahalak owner dashboard.`,
    });
    return true;
  } catch (error) {
    console.error("Owner worker-withdrawal email failed", { name: error?.name, code: error?.code });
    return false;
  }
}

export async function getOwnerRequestApplications(ownerId, requestId, { executor = sql } = {}) {
  const [request] = await executor`
    select hr.id, hr.workers_needed,
           (select count(*)::int from worker_request_applications wa where wa.help_request_id = hr.id and wa.status = 'accepted') as accepted_count,
           (select count(*)::int from worker_request_applications wa where wa.help_request_id = hr.id and wa.status = 'applied') as applicants_count,
           case when hr.status = 'open' and help_request_has_ended(hr.shift_date, hr.end_time)
             then 'expired' else hr.status end as status,
           help_request_has_ended(hr.shift_date, hr.end_time) as request_ended,
           hr.role, hr.shift_date, hr.start_time, hr.end_time, hr.pay_inr,
           s.shop_name, m.name as market_name
    from help_requests hr join shops s on s.id = hr.shop_id join markets m on m.id = s.market_id
    where hr.id = ${requestId} and s.owner_id = ${ownerId}`;
  if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
  const applications = await executor`
    select a.id, a.worker_id, a.status, a.applied_at, a.decided_at,
           coalesce(wp.full_name, u.name) as full_name,
           case when a.status = 'accepted' then wp.phone else null end as phone,
           help_request_has_ended(hr.shift_date, hr.end_time) as request_ended,
           c.completed_at as completion_at,
           r.id as review_id, r.rating as review_rating, r.feedback as review_feedback,
           r.created_at as review_created_at, r.updated_at as review_updated_at,
           coalesce((
             select jsonb_agg(jsonb_build_object(
               'id', history.id,
               'rating', history.rating,
               'feedback', history.feedback,
               'createdAt', history.created_at,
               'shiftDate', history_request.shift_date,
               'role', history_request.role,
               'shopName', history_shop.shop_name
             ) order by history.created_at desc)
             from worker_reviews history
             join help_requests history_request on history_request.id = history.help_request_id
             join shops history_shop on history_shop.id = history_request.shop_id
             where history.worker_id = a.worker_id
           ), '[]'::jsonb) as reviews
    from worker_request_applications a join users u on u.id = a.worker_id
    join worker_profiles wp on wp.user_id = a.worker_id
    join help_requests hr on hr.id = a.help_request_id
    left join worker_request_completions c on c.help_request_id = a.help_request_id and c.worker_id = a.worker_id
    left join worker_reviews r on r.completion_id = c.id
    where a.help_request_id = ${requestId}
    order by case a.status when 'applied' then 0 when 'accepted' then 1 when 'declined' then 2 else 3 end, a.applied_at`;
  return { request, applications: applications.map(normalizeRow) };
}

export async function decideOwnerRequestApplication(ownerId, requestId, applicationId, decision) {
  const result = await sql.begin(async (tx) => {
    const [request] = await tx`
      select hr.id, hr.workers_needed, hr.status, hr.role, hr.shift_date,
             hr.start_time, hr.end_time, s.shop_name,
             help_request_has_ended(hr.shift_date, hr.end_time) as ended
      from help_requests hr join shops s on s.id = hr.shop_id
      where hr.id = ${requestId} and s.owner_id = ${ownerId}
      for update of hr`;
    if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
    if (request.status !== "open" || request.ended) throw new WorkerRequestApplicationError(409, "This request is no longer open for decisions.");

    const [application] = await tx`
      select a.id, a.worker_id, a.status, wp.status as worker_status,
             u.role as account_role, u.email, u.name, u.email_verified_at
      from worker_request_applications a
      join worker_profiles wp on wp.user_id = a.worker_id
      join users u on u.id = a.worker_id
      where a.id = ${applicationId} and a.help_request_id = ${requestId}
      for update of a, wp`;
    if (!application) throw new WorkerRequestApplicationError(404, "Application not found.");
    if (application.status !== "applied") throw new WorkerRequestApplicationError(409, "This application has already been decided or withdrawn.");
    if (decision === "accepted") {
      if (application.workerStatus !== "approved" || application.accountRole !== "user") {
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
    const acceptanceDetails = decision === "accepted" && application.email && application.emailVerifiedAt
      ? {
          workerName: application.name,
          workerEmail: application.email,
          shopName: request.shopName,
          role: request.role,
          shiftDate: request.shiftDate,
          startTime: request.startTime,
          endTime: request.endTime,
        }
      : null;

    return { updated, acceptanceDetails };
  });

  if (result.acceptanceDetails) {
    await deliverWorkerAcceptanceEmail(result.acceptanceDetails, {
      sendMail,
      isConfigured: emailConfigured,
      appBaseUrl: process.env.APP_BASE_URL,
    });
  }

  return result.updated;
}
