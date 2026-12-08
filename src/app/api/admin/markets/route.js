import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { AdminActionError, createMarket } from "@/app/lib/admin/shops";
import { isSameOrigin } from "@/app/lib/same-origin";

const bodySchema = z.object({
  city: z.string().trim().min(1).max(100),
  areaName: z.string().trim().min(1).max(100),
  marketName: z.string().trim().min(1).max(120),
});

export const POST = withRole(ROLES.ADMIN, async (request, { user }) => {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a city, area or locality, and market name." }, { status: 400 });
  }

  try {
    return NextResponse.json(await createMarket({ adminId: user.id, ...parsed.data }), { status: 201 });
  } catch (error) {
    if (error instanceof AdminActionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Market creation failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not create the market right now. Please try again." }, { status: 500 });
  }
});
