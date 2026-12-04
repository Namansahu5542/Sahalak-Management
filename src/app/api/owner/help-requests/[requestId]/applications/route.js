import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { isSameOrigin } from "@/app/lib/same-origin";
import {
  decideOwnerRequestApplication,
  getOwnerRequestApplications,
  WorkerRequestApplicationError,
} from "@/app/lib/worker/applications";

const headers = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
const idSchema = z.uuid();

export const GET = withRole(ROLES.OWNER, async (_request, { user, params }) => {
  const { requestId } = await params;
  const id = idSchema.safeParse(requestId);
  if (!id.success) return json({ error: "Invalid request." }, 400);
  try {
    return json(await getOwnerRequestApplications(user.id, id.data));
  } catch (error) {
    if (error instanceof WorkerRequestApplicationError) return json({ error: error.message }, error.status);
    console.error("Owner application list failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not load applicants right now." }, 500);
  }
});

export const PATCH = withRole(ROLES.OWNER, async (request, { user, params }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const { requestId } = await params;
  const id = idSchema.safeParse(requestId);
  const body = z.object({ applicationId: idSchema, decision: z.enum(["accepted", "declined"]) }).strict().safeParse(await request.json().catch(() => null));
  if (!id.success || !body.success) return json({ error: "Invalid application decision." }, 400);
  try {
    const application = await decideOwnerRequestApplication(user.id, id.data, body.data.applicationId, body.data.decision);
    return json({ application });
  } catch (error) {
    if (error instanceof WorkerRequestApplicationError) return json({ error: error.message }, error.status);
    console.error("Owner application decision failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not save this decision right now." }, 500);
  }
});
