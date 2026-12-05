import "server-only";
import { sql } from "@/app/lib/db";

export class WorkerPushSubscriptionError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerPushSubscriptionError";
    this.status = status;
  }
}

export async function saveWorkerPushSubscription(workerId, subscription) {
  return sql.begin(async (tx) => {
    const [worker] = await tx`
      select status from worker_profiles where user_id = ${workerId} for update`;
    if (!worker) throw new WorkerPushSubscriptionError(404, "Worker application not found.");
    if (worker.status !== "approved") {
      throw new WorkerPushSubscriptionError(403, "Only approved workers can enable push alerts.");
    }

    const saved = await tx`
      insert into worker_push_subscriptions (worker_id, endpoint, p256dh, auth, updated_at)
      values (${workerId}, ${subscription.endpoint}, ${subscription.keys.p256dh}, ${subscription.keys.auth}, now())
      on conflict (endpoint) do update
      set p256dh = excluded.p256dh,
          auth = excluded.auth,
          updated_at = now()
      where worker_push_subscriptions.worker_id = excluded.worker_id
      returning id`;
    if (!saved[0]) {
      throw new WorkerPushSubscriptionError(409, "This device subscription belongs to another account. Disable it there before enabling push here.");
    }
    return { saved: true };
  });
}

/** Remove only this user's device endpoint. This remains available after suspension. */
export async function deleteWorkerPushSubscription(workerId, endpoint) {
  await sql`
    delete from worker_push_subscriptions
    where worker_id = ${workerId} and endpoint = ${endpoint}`;
  return { removed: true };
}
