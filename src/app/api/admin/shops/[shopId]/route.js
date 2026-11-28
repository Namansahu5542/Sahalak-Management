import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { AdminActionError, reviewShop } from "@/app/lib/admin/shops";
import { isSameOrigin } from "@/app/lib/same-origin";

const bodySchema = z.object({
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(500).optional(),
  expectedStatus: z.enum(["pending", "verified", "rejected"]),
  expectedUpdatedAt: z.iso.datetime(),
});

// Admins only. withRole loads the current role from the database on every call.
export const PATCH = withRole(ROLES.ADMIN, async (request, { user, params }) => {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  }

  const { shopId } = await params;
  if (!z.uuid().safeParse(shopId).success) {
    return NextResponse.json({ error: "Unknown shop." }, { status: 404 });
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "The review request was not valid. Reload the page and try again." }, { status: 400 });
  }

  try {
    const result = await reviewShop({ adminId: user.id, shopId, ...body.data });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AdminActionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Shop review failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not save the review right now. Please try again." }, { status: 500 });
  }
});