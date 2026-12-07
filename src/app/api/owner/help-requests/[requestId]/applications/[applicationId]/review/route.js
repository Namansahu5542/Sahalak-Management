import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { isSameOrigin } from "@/app/lib/same-origin";
import { WorkerRequestApplicationError } from "@/app/lib/worker/applications";
import { saveWorkerReview } from "@/app/lib/worker/reviews";

const headers = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
const idSchema = z.uuid();
const bodySchema = z.object({ rating: z.number().int().min(1).max(5), feedback: z.string().trim().max(1000).default("") }).strict();

export const POST = withRole(ROLES.OWNER, async (request, { user, params }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const { requestId, applicationId } = await params;
  const requestKey = idSchema.safeParse(requestId);
  const applicationKey = idSchema.safeParse(applicationId);
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!requestKey.success || !applicationKey.success || !body.success) return json({ error: "Enter a rating from 1 to 5 and feedback under 1,000 characters." }, 400);
  try {
    const review = await saveWorkerReview(user.id, requestKey.data, applicationKey.data, body.data);
    return json({ review });
  } catch (error) {
    if (error instanceof WorkerRequestApplicationError) return json({ error: error.message }, error.status);
    console.error("Owner worker review save failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not save this review right now." }, 500);
  }
});
