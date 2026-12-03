import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { AdminActionError } from "@/app/lib/admin/shops";
import { isSameOrigin } from "@/app/lib/same-origin";
import { reviewWorker, suspendWorker } from "../../../../lib/admin/workers";

const bodySchema = z
  .object({
    decision: z.enum(["approve", "reject"]),
    expectedStatus: z.literal("pending"),
    expectedSubmittedAt: z.iso.datetime({ precision: 6 }),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine(
    (body) => body.decision !== "reject" || (body.reason?.length ?? 0) >= 5,
    {
      path: ["reason"],
      message: "A rejection reason must contain at least 5 characters.",
    }
  );

const suspendSchema = z.object({
  decision: z.literal("suspend"),
  expectedStatus: z.literal("approved"),
  expectedReviewedAt: z.iso.datetime({ precision: 6 }),
}).strict();

const handler = withRole(ROLES.ADMIN, async (request, { user, params }) => {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "Request could not be verified." },
      { status: 403 }
    );
  }

  const { userId } = await params;
  if (!z.uuid().safeParse(userId).success) {
    return NextResponse.json({ error: "Unknown worker." }, { status: 404 });
  }

  const rawBody = await request.json().catch(() => null);
  const body = bodySchema.safeParse(rawBody);
  const suspension = suspendSchema.safeParse(rawBody);
  if (!body.success && !suspension.success) {
    return NextResponse.json(
      { error: "The review request was not valid. Reload and try again." },
      { status: 400 }
    );
  }

  try {
    const result = suspension.success
      ? await suspendWorker({ adminId: user.id, userId, ...suspension.data })
      : await reviewWorker({ adminId: user.id, userId, ...body.data });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AdminActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    console.error("Worker review failed", {
      name: error?.name,
      code: error?.code,
    });
    return NextResponse.json(
      { error: "Could not save the review right now. Please try again." },
      { status: 500 }
    );
  }
});

export async function PATCH(request, context) {
  const response = await handler(request, context);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
