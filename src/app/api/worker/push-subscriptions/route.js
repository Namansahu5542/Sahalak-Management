import { NextResponse } from "next/server";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { isSameOrigin } from "@/app/lib/same-origin";
import {
  pushSubscriptionRemovalSchema,
  pushSubscriptionSchema,
} from "@/app/lib/worker/push-subscription-validation.mjs";
import {
  deleteWorkerPushSubscription,
  saveWorkerPushSubscription,
  WorkerPushSubscriptionError,
} from "@/app/lib/worker/push-subscriptions";

const responseHeaders = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers: responseHeaders });

async function parseBody(request, schema) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 8192) return { error: "Request is too large." };
  const body = await request.text().catch(() => "");
  if (body.length > 8192) return { error: "Request is too large." };
  let value;
  try {
    value = JSON.parse(body);
  } catch {
    return { error: "Push subscription details are invalid." };
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) return { error: "Push subscription details are invalid." };
  return { data: parsed.data };
}

export const POST = withRole(ROLES.USER, async (request, { user }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const parsed = await parseBody(request, pushSubscriptionSchema);
  if (parsed.error) return json({ error: parsed.error }, 400);
  try {
    return json(await saveWorkerPushSubscription(user.id, parsed.data));
  } catch (error) {
    if (error instanceof WorkerPushSubscriptionError) return json({ error: error.message }, error.status);
    console.error("Worker push subscription save failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not enable push on this device right now." }, 500);
  }
});

export const DELETE = withRole(ROLES.USER, async (request, { user }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const parsed = await parseBody(request, pushSubscriptionRemovalSchema);
  if (parsed.error) return json({ error: parsed.error }, 400);
  try {
    return json(await deleteWorkerPushSubscription(user.id, parsed.data.endpoint));
  } catch (error) {
    console.error("Worker push subscription removal failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not disable push on this device right now." }, 500);
  }
});
