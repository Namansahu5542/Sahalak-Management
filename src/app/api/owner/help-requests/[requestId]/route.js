import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/app/lib/db";
import { withRole, ROLES } from "@/app/lib/auth/require-role";
const schema = z.object({ status: z.literal("closed") });

function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }

export const PATCH = withRole([ROLES.OWNER], async (request, { user, params }) => {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const { requestId } = await params;
  const id = z.uuid().safeParse(requestId);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ error: "Invalid help request." }, { status: 400 });
  const [row] = await sql.begin(async (tx) => {
    const [requestRow] = await tx`select r.id,r.status from help_requests r join shops s on s.id=r.shop_id where r.id=${id.data} and s.owner_id=${user.id} for update of r`;
    if (!requestRow) return [];
    const [updated] = await tx`update help_requests set status=${parsed.data.status} where id=${id.data} returning id,status`;
    if (parsed.data.status !== "open") await tx`delete from worker_notifications where help_request_id=${id.data}`;
    return [updated];
  });
  if (!row) return NextResponse.json({ error: "Help request not found." }, { status: 404 });
  return NextResponse.json({ request: row });
});
