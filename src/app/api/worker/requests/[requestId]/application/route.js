import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { isSameOrigin } from "@/app/lib/same-origin";
import {
  applyToHelpRequest,
  withdrawHelpRequestApplication,
  WorkerRequestApplicationError,
} from "@/app/lib/worker/applications";

const headers = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
const withRequestId = (handler) => withRole(ROLES.USER, async (request, context) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const { requestId } = await context.params;
  const parsed = z.uuid().safeParse(requestId);
  if (!parsed.success) return json({ error: "Invalid request." }, 400);
  try {
    return await handler(request, context.user, parsed.data);
  } catch (error) {
    if (error instanceof WorkerRequestApplicationError) return json({ error: error.message }, error.status);
    console.error("Worker request application failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not update your application right now." }, 500);
  }
});

export const POST = withRequestId(async (_request, user, requestId) =>
  json({ application: await applyToHelpRequest(user.id, requestId) }, 201));

export const DELETE = withRequestId(async (_request, user, requestId) =>
  json({ application: await withdrawHelpRequestApplication(user.id, requestId) }));
