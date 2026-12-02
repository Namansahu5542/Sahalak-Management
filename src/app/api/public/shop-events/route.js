import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/app/lib/db";

const schema = z.object({ shopId: z.uuid(), kind: z.literal("navigate") });
function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }
export async function POST(request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  const address = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) return new NextResponse(null, { status: 204 });
  const rateKey = createHmac("sha256", secret).update(address).digest("hex");
  try {
    const inserted = await sql.begin(async (tx) => {
      await tx`delete from shop_event_limits where last_event_at < now() - interval '30 days'`;
      const [shop] = await tx`select s.id from shops s join markets m on m.id=s.market_id where s.id=${parsed.data.shopId} and s.status='verified' and m.status='active'`;
      if (!shop) return false;
      const [limit] = await tx`insert into shop_event_limits (shop_id,rate_key,last_event_at) values (${shop.id},${rateKey},now()) on conflict (shop_id,rate_key) do update set last_event_at=excluded.last_event_at where shop_event_limits.last_event_at < now() - interval '10 seconds' returning shop_id`;
      if (!limit) return false;
      await tx`insert into shop_events (shop_id,kind) values (${shop.id},'navigate')`;
      return true;
    });
    return inserted ? NextResponse.json({ ok: true }, { status: 202 }) : new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Public shop event could not be recorded", { name: error?.name, code: error?.code });
    return new NextResponse(null, { status: 204 });
  }
}
