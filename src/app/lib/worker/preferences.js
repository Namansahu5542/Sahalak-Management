import "server-only";
import { sql } from "@/app/lib/db";
import { HELP_REQUEST_ROLES } from "@/app/lib/shops/dashboard-constants";

export class WorkerPreferencesError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerPreferencesError";
    this.status = status;
  }
}

async function requireApprovedWorker(client, userId, lock = false) {
  const rows = lock
    ? await client`select status from worker_profiles where user_id = ${userId} for update`
    : await client`select status from worker_profiles where user_id = ${userId}`;
  const worker = rows[0];
  if (!worker) throw new WorkerPreferencesError(404, "Worker application not found.");
  if (worker.status !== "approved") {
    throw new WorkerPreferencesError(403, "Only approved workers can manage preferences.");
  }
}

/** Load only active markets and the signed-in approved worker's own saved choices. */
export async function getWorkerPreferences(userId) {
  await requireApprovedWorker(sql, userId);
  const [markets, selectedMarkets, selectedWorkTypes, [settings]] = await Promise.all([
    sql`select id, name, slug from markets where status = 'active' order by name`,
    sql`select pref.market_id from worker_market_preferences pref
      join markets m on m.id = pref.market_id and m.status = 'active'
      where pref.user_id = ${userId}`,
    sql`select work_type from worker_work_type_preferences where user_id = ${userId} order by work_type`,
    sql`select alerts_paused from worker_preferences where user_id = ${userId} limit 1`,
  ]);
  return {
    markets,
    marketIds: selectedMarkets.map((row) => row.marketId),
    workTypes: selectedWorkTypes.map((row) => row.workType),
    availableWorkTypes: HELP_REQUEST_ROLES,
    alertsPaused: settings?.alertsPaused ?? false,
  };
}

/** Replace preferences atomically after checking current approval and active-market membership. */
export async function saveWorkerPreferences(userId, preferences) {
  return sql.begin(async (tx) => {
    await requireApprovedWorker(tx, userId, true);
    const activeMarkets = await tx`
      select id from markets
      where status = 'active' and id = any(${preferences.marketIds}::uuid[])`;
    if (activeMarkets.length !== preferences.marketIds.length) {
      throw new WorkerPreferencesError(400, "Choose only currently active markets.");
    }

    await tx`
      insert into worker_preferences (user_id, alerts_paused, updated_at)
      values (${userId}, ${preferences.alertsPaused}, now())
      on conflict (user_id) do update
      set alerts_paused = excluded.alerts_paused, updated_at = now()`;

    await tx`delete from worker_market_preferences where user_id = ${userId}`;
    await tx`insert into worker_market_preferences (user_id, market_id)
      select ${userId}, chosen.id from unnest(${preferences.marketIds}::uuid[]) as chosen(id)`;

    await tx`delete from worker_work_type_preferences where user_id = ${userId}`;
    await tx`insert into worker_work_type_preferences (user_id, work_type)
      select ${userId}, chosen.work_type from unnest(${preferences.workTypes}::text[]) as chosen(work_type)`;

    return { marketIds: preferences.marketIds, workTypes: preferences.workTypes, alertsPaused: preferences.alertsPaused };
  });
}
