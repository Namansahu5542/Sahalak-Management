import "server-only";
import { sql } from "@/app/lib/db";
import { ageOnDate, WORKER_MIN_AGE } from "@/app/lib/validation/age";

export class WorkerApplicationError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerApplicationError";
    this.status = status;
  }
}

/** The signed-in user's own application. Never returns the document path. */
export async function getOwnWorkerApplication(userId) {
  const [row] = await sql`
    select status, full_name, phone, rejection_reason, submitted_at, reviewed_at
    from worker_profiles
    where user_id = ${userId}`;
  
  if (!row) return null;
  
  return {
    status: row.status,
    fullName: row.full_name,
    phone: row.phone,
    rejectionReason: row.rejection_reason,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
  };
}

/**
 * Creates or resubmits an application in one transaction.
 * - Only a verified `user` may apply (re-checked in the database, not the JWT).
 * - pending / approved / suspended applications are never overwritten.
 * - a rejected application is reset to pending (resubmission).
 * Returns { previousDocumentPath } so the caller can delete the replaced object after commit.
 */
export async function submitWorkerApplication({ userId, fullName, phone, dateOfBirth, document }) {
  // The route validated this already; checking again keeps the 18+ rule true for any other caller.
  const age = ageOnDate(dateOfBirth);
  if (age === null || age < WORKER_MIN_AGE) {
    throw new WorkerApplicationError(400, `You must be ${WORKER_MIN_AGE} or older to work through Sahalak.`);
  }

  return sql.begin(async (tx) => {
    const [user] = await tx`select role, email_verified_at from users where id = ${userId} for share`;
    if (!user || user.role !== "user" || !user.emailVerifiedAt) {
      throw new WorkerApplicationError(403, "Only verified customer accounts can apply as workers.");
    }

    const [existing] = await tx`
      select status, document_path from worker_profiles where user_id = ${userId} for update`;

    if (existing) {
      if (existing.status !== "rejected") {
        throw new WorkerApplicationError(409, "You already have a worker application.");
      }
      await tx`
        update worker_profiles set
          status = 'pending',
          full_name = ${fullName},
          phone = ${phone},
          date_of_birth = ${dateOfBirth}::date,
          document_path = ${document.path},
          document_content_type = ${document.contentType},
          document_size = ${document.size},
          rejection_reason = null,
          submitted_at = now(),
          reviewed_by = null,
          reviewed_at = null,
          document_delete_after = null
        where user_id = ${userId}`;
      return { previousDocumentPath: existing.documentPath ?? null };
    }

    const inserted = await tx`
      insert into worker_profiles (user_id, full_name, phone, date_of_birth, document_path, document_content_type, document_size)
      values (${userId}, ${fullName}, ${phone}, ${dateOfBirth}::date, ${document.path}, ${document.contentType}, ${document.size})
      on conflict (user_id) do nothing
      returning user_id`;
    if (inserted.length === 0) throw new WorkerApplicationError(409, "You already have a worker application.");
    return { previousDocumentPath: null };
  });
}