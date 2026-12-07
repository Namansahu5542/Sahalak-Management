import "server-only";
import { sql } from "../db/index.js";
import { WorkerRequestApplicationError } from "./applications.js";

export async function confirmWorkerShiftCompletedTx(tx, ownerId, requestId, applicationId) {
    const [request] = await tx`
      select hr.id, hr.shift_date, hr.end_time,
             help_request_has_ended(hr.shift_date, hr.end_time) as ended
      from help_requests hr join shops s on s.id = hr.shop_id
      where hr.id = ${requestId} and s.owner_id = ${ownerId}
      for update of hr`;
    if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
    if (!request.ended) throw new WorkerRequestApplicationError(409, "You can confirm completion after the scheduled shift ends.");

    const [application] = await tx`
      select id, worker_id, status from worker_request_applications
      where id = ${applicationId} and help_request_id = ${requestId}
      for update`;
    if (!application) throw new WorkerRequestApplicationError(404, "Application not found.");
    if (application.status !== "accepted") {
      throw new WorkerRequestApplicationError(409, "Only an accepted worker can be marked as completed.");
    }

    const [completion] = await tx`
      insert into worker_request_completions (help_request_id, worker_id, completed_by)
      values (${requestId}, ${application.workerId}, ${ownerId})
      on conflict (help_request_id, worker_id) do nothing
      returning id, completed_at`;
    if (!completion) throw new WorkerRequestApplicationError(409, "This shift has already been marked completed.");

    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (${ownerId}, 'worker_shift.completed', 'worker_request_completion', ${completion.id}, ${JSON.stringify({ requestId, workerId: application.workerId })}::jsonb)`;
    return { completionId: completion.id, completedAt: completion.completedAt };
}

export async function confirmWorkerShiftCompleted(ownerId, requestId, applicationId) {
  return sql.begin((tx) => confirmWorkerShiftCompletedTx(tx, ownerId, requestId, applicationId));
}

export async function saveWorkerReviewTx(tx, ownerId, requestId, applicationId, { rating, feedback }) {
    const [request] = await tx`
      select hr.id, help_request_has_ended(hr.shift_date, hr.end_time) as ended
      from help_requests hr join shops s on s.id = hr.shop_id
      where hr.id = ${requestId} and s.owner_id = ${ownerId}
      for update of hr`;
    if (!request) throw new WorkerRequestApplicationError(404, "Request not found.");
    if (!request.ended) throw new WorkerRequestApplicationError(409, "Reviews are available after the scheduled shift ends.");

    const [application] = await tx`
      select a.id, a.worker_id, a.status
      from worker_request_applications a
      where a.id = ${applicationId} and a.help_request_id = ${requestId}
      for update`;
    if (!application) throw new WorkerRequestApplicationError(404, "Application not found.");
    if (application.status !== "accepted") {
      throw new WorkerRequestApplicationError(409, "Only an accepted worker can be reviewed.");
    }

    const [completion] = await tx`
      select id from worker_request_completions
      where help_request_id = ${requestId} and worker_id = ${application.workerId}
      for update`;
    if (!completion) throw new WorkerRequestApplicationError(409, "Confirm this shift was completed before writing a review.");

    const [existing] = await tx`select id from worker_reviews where completion_id = ${completion.id} for update`;
    const [review] = existing
      ? await tx`
          update worker_reviews
          set rating = ${rating}, feedback = ${feedback}, owner_id = ${ownerId}, updated_at = now()
          where id = ${existing.id}
          returning id, rating, feedback, created_at, updated_at`
      : await tx`
          insert into worker_reviews (completion_id, help_request_id, worker_id, owner_id, rating, feedback)
          values (${completion.id}, ${requestId}, ${application.workerId}, ${ownerId}, ${rating}, ${feedback})
          returning id, rating, feedback, created_at, updated_at`;

    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (${ownerId}, ${existing ? "worker_review.edited" : "worker_review.created"}, 'worker_review', ${review.id}, ${JSON.stringify({ requestId, workerId: application.workerId, rating })}::jsonb)`;
    return review;
}

export async function saveWorkerReview(ownerId, requestId, applicationId, reviewData) {
  return sql.begin((tx) => saveWorkerReviewTx(tx, ownerId, requestId, applicationId, reviewData));
}

export async function getWorkerReviewHistory(workerId) {
  return sql`
    select r.id, r.rating, r.feedback, r.created_at, r.updated_at,
           hr.role, hr.shift_date, hr.start_time, hr.end_time,
           s.shop_name, m.name as market_name, ar.city
    from worker_reviews r
    join help_requests hr on hr.id = r.help_request_id
    join shops s on s.id = hr.shop_id
    join markets m on m.id = s.market_id
    join areas ar on ar.id = m.area_id
    where r.worker_id = ${workerId}
    order by r.created_at desc, r.id desc`;
}
