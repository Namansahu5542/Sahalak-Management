import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { isSameOrigin } from "@/app/lib/same-origin";
import { HELP_REQUEST_ROLES } from "@/app/lib/shops/dashboard-constants";
import {
  getWorkerPreferences,
  saveWorkerPreferences,
  WorkerPreferencesError,
} from "@/app/lib/worker/preferences";

const headers = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
const unique = (values) => new Set(values).size === values.length;
const preferencesSchema = z.object({
  marketIds: z.array(z.uuid()).min(1).max(100).refine(unique, "Choose each market only once."),
  workTypes: z.array(z.enum(HELP_REQUEST_ROLES)).min(1).max(HELP_REQUEST_ROLES.length).refine(unique, "Choose each work type only once."),
  alertsPaused: z.boolean(),
}).strict();

export const GET = withRole(ROLES.USER, async (_request, { user }) => {
  try {
    return json({ preferences: await getWorkerPreferences(user.id) });
  } catch (error) {
    if (error instanceof WorkerPreferencesError) return json({ error: error.message }, error.status);
    console.error("Worker preferences load failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not load worker preferences right now." }, 500);
  }
});

export const PATCH = withRole(ROLES.USER, async (request, { user }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const parsed = preferencesSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Choose at least one market and work type, then try again." }, 400);
  try {
    return json({ preferences: await saveWorkerPreferences(user.id, parsed.data) });
  } catch (error) {
    if (error instanceof WorkerPreferencesError) return json({ error: error.message }, error.status);
    console.error("Worker preferences save failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not save worker preferences right now." }, 500);
  }
});
