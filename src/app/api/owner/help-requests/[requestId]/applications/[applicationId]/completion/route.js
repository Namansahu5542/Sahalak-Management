import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { isSameOrigin } from "@/app/lib/same-origin";
import { WorkerRequestApplicationError } from "@/app/lib/worker/applications";
import { confirmWorkerShiftCompleted } from "@/app/lib/worker/reviews";

const headers = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
const idSchema = z.uuid();

export const POST = withRole(ROLES.OWNER, async (request, { user, params }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const { requestId, applicationId } = await params;
  const requestKey = idSchema.safeParse(requestId);
  const applicationKey = idSchema.safeParse(applicationId);
  if (!requestKey.success || !applicationKey.success) return json({ error: "Invalid shift." }, 400);
  try {
    const completion = await confirmWorkerShiftCompleted(user.id, requestKey.data, applicationKey.data);
    return json({ completion });
  } catch (error) {
    if (error instanceof WorkerRequestApplicationError) return json({ error: error.message }, error.status);
    console.error("Owner shift completion failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not confirm shift completion right now." }, 500);
  }
});
