import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/app/lib/db";
import { withRole, ROLES } from "@/app/lib/auth/require-role";
const schema = z.object({ isOpen: z.boolean() });
function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }
export const PATCH = withRole([ROLES.OWNER], async (request, { user }) => {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose an open or closed state." }, { status: 400 });
  const [shop] = await sql`update shops set is_open = ${parsed.data.isOpen} where owner_id = ${user.id} returning is_open`;
  if (!shop) return NextResponse.json({ error: "Shop not found." }, { status: 404 });
  return NextResponse.json({ isOpen: shop.isOpen });
});
