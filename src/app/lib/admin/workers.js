import "server-only";
import { sql } from "@/app/lib/db";
import { AdminActionError } from "@/app/lib/admin/shops";
import { WORKER_MAX_AGE, WORKER_MIN_AGE } from "@/app/lib/validation/age";

export const WORKER_REVIEW_STATUSES = ["pending", "approved", "rejected", "suspended"];

// Format in PostgreSQL, rather than passing through JavaScript Date, so the
// submittedAt version retains PostgreSQL's full microsecond precision.
export async function listWorkersForReview(status) {
  return sql`
    select user_id, full_name, phone, status,
           to_char(date_of_birth, 'YYYY-MM-DD') as date_of_birth,
           date_part('year', age((now() at time zone 'Asia/Kolkata')::date, date_of_birth))::int as age,
           to_char(submitted_at at time zone 'UTC',
                   'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as submitted_at,
           reviewed_at, rejection_reason,
           to_char(reviewed_at at time zone 'UTC',
                   'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as reviewed_at_version,
           (document_path is not null) as has_document
    from worker_profiles
    where status = ${status}
    order by submitted_at asc, user_id asc`;
}

export async function getWorkerReviewCounts() {
  const [counts] = await sql`
    select count(*) filter (where status = 'pending')::int as pending,
           count(*) filter (where status = 'approved')::int as approved,
           count(*) filter (where status = 'rejected')::int as rejected,
           count(*) filter (where status = 'suspended')::int as suspended
    from worker_profiles`;
  return counts;
}

export async function reviewWorker({
  adminId,
  userId,
  decision,
  expectedStatus,
  expectedSubmittedAt,
  reason,
}) {
  const target = decision === "approve" ? "approved" : "rejected";
  const cleanReason = (reason || "").trim();

  if (decision !== "approve" && decision !== "reject") {
    throw new AdminActionError(400, "Invalid review decision.");
  }
  if (expectedStatus !== "pending") {
    throw new AdminActionError(400, "Only pending applications can be reviewed.");
  }
  if (target === "rejected" && cleanReason.length < 5) {
    throw new AdminActionError(
      400,
      "Give the worker a reason of at least 5 characters."
    );
  }

  return sql.begin(async (tx) => {
    const [worker] = await tx`
      select user_id, status,
             submitted_at = ${expectedSubmittedAt}::timestamptz as fresh,
             (document_path is not null) as has_document,
             (date_of_birth is not null) as has_dob,
             coalesce(date_part('year', age((now() at time zone 'Asia/Kolkata')::date, date_of_birth)) between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE}, false) as has_eligible_age
      from worker_profiles
      where user_id = ${userId}
      for update`;

    if (!worker) {
      throw new AdminActionError(404, "This application no longer exists.");
    }
    if (worker.status !== expectedStatus || !worker.fresh) {
      throw new AdminActionError(
        409,
        "This application has changed. Reload and review it again."
      );
    }

    if (target === "approved" && !worker.hasDocument) {
      throw new AdminActionError(
        400,
        "A document must be available before this application can be approved."
      );
    }

    if (target === "approved" && !worker.hasDob) {
      throw new AdminActionError(400, "This application has no date of birth, so it cannot be approved. Ask the worker to complete the date-of-birth prompt.");
    }
    if (target === "approved" && !worker.hasEligibleAge) {
      throw new AdminActionError(400, `The worker must be between ${WORKER_MIN_AGE} and ${WORKER_MAX_AGE} to be approved.`);
    }

    await tx`
      update worker_profiles
      set status = ${target},
          reviewed_by = ${adminId},
          reviewed_at = now(),
          rejection_reason = ${target === "rejected" ? cleanReason : null},
          document_delete_after = now() + interval '30 days'
      where user_id = ${userId}`;

    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (
        ${adminId}, ${`worker.${target}`}, 'worker', ${userId},
        ${tx.json({
          from: worker.status,
          to: target,
          reason: target === "rejected" ? cleanReason : null,
        })}
      )`;

    return { status: target };
  });
}

export async function suspendWorker({ adminId, userId, expectedStatus, expectedReviewedAt }) {
  if (expectedStatus !== "approved") {
    throw new AdminActionError(400, "Only approved workers can be suspended.");
  }

  return sql.begin(async (tx) => {
    const [worker] = await tx`
      select user_id, status,
             reviewed_at = ${expectedReviewedAt}::timestamptz as fresh
      from worker_profiles
      where user_id = ${userId}
      for update`;
    if (!worker) throw new AdminActionError(404, "This application no longer exists.");
    if (worker.status !== expectedStatus || !worker.fresh) {
      throw new AdminActionError(409, "This application has changed. Reload and review it again.");
    }

    await tx`
      update worker_profiles
      set status = 'suspended', reviewed_by = ${adminId}, reviewed_at = now(),
          document_delete_after = now() + interval '30 days'
      where user_id = ${userId}`;
    await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (${adminId}, 'worker.suspended', 'worker', ${userId},
              ${tx.json({ from: worker.status, to: 'suspended' })})`;
    return { status: "suspended" };
  });
}
