import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { AdminActionError, MARKET_STATUSES, setMarketStatus } from "@/app/lib/admin/shops";
import { isSameOrigin } from "@/app/lib/same-origin";

const bodySchema = z.object({ status: z.enum(MARKET_STATUSES) });

export const PATCH = withRole(ROLES.ADMIN, async (request, { user, params }) => {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  }

  const { marketId } = await params;
  if (!z.uuid().safeParse(marketId).success) {
    return NextResponse.json({ error: "Unknown market." }, { status: 404 });
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Choose draft, active, or archived." }, { status: 400 });
  }

  try {
    const result = await setMarketStatus({ adminId: user.id, marketId, status: body.data.status });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AdminActionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Market status change failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not change the market right now. Please try again." }, { status: 500 });
  }
});
