import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/app/lib/db";
import { withRole, ROLES } from "@/app/lib/auth/require-role";
import { HELP_REQUEST_ROLES, MAX_OPEN_HELP_REQUESTS } from "@/app/lib/shops/dashboard-constants";

const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const schema = z.object({ role: z.enum(HELP_REQUEST_ROLES), workersNeeded: z.coerce.number().int().min(1).max(10), shiftDate: z.iso.date(), startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), payInr: z.coerce.number().int().min(0).max(1000000), note: z.string().trim().max(200).default("") }).refine((value) => value.shiftDate >= todayInIndia(), { path: ["shiftDate"], message: "Choose today or a future date." }).refine((value) => value.endTime > value.startTime, { path: ["endTime"], message: "End time must be after start time." });
function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }
export const POST = withRole([ROLES.OWNER], async (request, { user }) => {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Check the request details." }, { status: 400 });
  try {
    const row = await sql.begin(async (tx) => {
      const [shop] = await tx`select id,status from shops where owner_id = ${user.id} for update`;
      if (!shop) throw Object.assign(new Error("Set up your shop first."), { status: 404 });
      if (shop.status !== "verified") throw Object.assign(new Error("Your shop must be approved before posting a help request."), { status: 403 });
      const [{ count }] = await tx`select count(*)::int as count from help_requests where shop_id = ${shop.id} and status = 'open'`;
      if (count >= MAX_OPEN_HELP_REQUESTS) throw Object.assign(new Error(`You can have up to ${MAX_OPEN_HELP_REQUESTS} open requests.`), { status: 409 });
      const value = parsed.data;
      const [created] = await tx`insert into help_requests (shop_id,role,workers_needed,shift_date,start_time,end_time,pay_inr,note) values (${shop.id},${value.role},${value.workersNeeded},${value.shiftDate},${value.startTime},${value.endTime},${value.payInr},${value.note}) returning id,role,workers_needed,shift_date,start_time,end_time,pay_inr,note,status,created_at`;
      return created;
    });
    return NextResponse.json({ request: row }, { status: 201 });
  } catch (error) {
    if (error.status) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Help request save failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not post this request." }, { status: 500 });
  }
});
