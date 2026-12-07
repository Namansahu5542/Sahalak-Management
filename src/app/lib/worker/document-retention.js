import "server-only";
import { sql } from "@/app/lib/db";
import { deleteWorkerDocument } from "@/app/lib/storage/worker-documents";

const BATCH_SIZE = 25;

/** Delete due private documents; keep review and application fields intact. */
export async function cleanupExpiredWorkerDocuments() {
  const candidates = await sql`
    select user_id, document_path
    from worker_profiles
    where document_path is not null
      and document_delete_after is not null
      and document_delete_after <= now()
    order by document_delete_after, user_id
    limit ${BATCH_SIZE}`;

  const counts = { deleted: 0, failed: 0, skipped: 0 };

  for (const candidate of candidates) {
    try {
      // Keep the profile row locked through Storage deletion. Review/resubmission
      // writes use the same row lock, so they cannot renew/replace this document
      // while its object is being deleted.
      const outcome = await sql.begin(async (tx) => {
        const [worker] = await tx`
          select document_path
          from worker_profiles
          where user_id = ${candidate.userId}
            and document_path = ${candidate.documentPath}
            and document_delete_after <= now()
          for update`;
        if (!worker) return "skipped";

        const removed = await deleteWorkerDocument(worker.documentPath);
        if (!removed) return "failed";

        const [cleared] = await tx`
          update worker_profiles
          set document_path = null,
              document_content_type = null,
              document_size = null,
              document_delete_after = null
          where user_id = ${candidate.userId}
            and document_path = ${candidate.documentPath}
            and document_delete_after <= now()
          returning user_id`;
        return cleared ? "deleted" : "skipped";
      });
      counts[outcome] += 1;
    } catch (error) {
      counts.failed += 1;
      console.error("Worker document cleanup item failed", { name: error?.name, code: error?.code });
    }
  }

  const [pending] = await sql`
    select exists (
      select 1 from worker_profiles
      where document_path is not null
        and document_delete_after is not null
        and document_delete_after <= now()
    ) as has_more`;

  return { scanned: candidates.length, ...counts, hasMore: pending.hasMore, batchSize: BATCH_SIZE };
}
