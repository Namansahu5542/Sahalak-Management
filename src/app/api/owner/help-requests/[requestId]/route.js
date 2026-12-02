import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/app/lib/db";
import { withRole, ROLES } from "@/app/lib/auth/require-role";
const schema = z.object({ status: z.enum(["closed", "filled"]) });
function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }
export const PATCH = withRole([ROLES.OWNER], async (request, { user, params }) => {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const { requestId } = await params;
  const id = z.uuid().safeParse(requestId);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ error: "Invalid help request." }, { status: 400 });
  const [row] = await sql`update help_requests r set status = ${parsed.data.status} from shops s where r.id = ${id.data} and r.shop_id = s.id and s.owner_id = ${user.id} returning r.id,r.status`;
  if (!row) return NextResponse.json({ error: "Help request not found." }, { status: 404 });
  return NextResponse.json({ request: row });
});
