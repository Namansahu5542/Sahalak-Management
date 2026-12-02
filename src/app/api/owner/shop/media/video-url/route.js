import { NextResponse } from "next/server";
import { z } from "zod";
import { withRole, ROLES } from "@/app/lib/auth/require-role";
import { createShopMediaUpload } from "@/app/lib/storage/shop-media";
import { sql } from "@/app/lib/db";
import { MAX_GALLERY_VIDEO_BYTES, MAX_VIDEOS_PER_SHOP } from "@/app/lib/shops/dashboard-constants";

const schema = z.object({ contentType: z.enum(["video/mp4", "video/webm"]), size: z.number().int().positive().max(MAX_GALLERY_VIDEO_BYTES) });
function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }
export const POST = withRole([ROLES.OWNER], async (request, { user }) => {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose an MP4 or WebM video up to 20 MB." }, { status: 400 });
  const [shop] = await sql`select id from shops where owner_id = ${user.id}`;
  if (!shop) return NextResponse.json({ error: "Set up your shop before adding gallery media." }, { status: 404 });
  const [{ count }] = await sql`select count(*)::int as count from shop_media where shop_id = ${shop.id} and kind = 'video'`;
  if (count >= MAX_VIDEOS_PER_SHOP) return NextResponse.json({ error: `You can add up to ${MAX_VIDEOS_PER_SHOP} videos.` }, { status: 409 });
  try { return NextResponse.json(await createShopMediaUpload(user.id, parsed.data.contentType)); }
  catch (error) { console.error("Could not create media upload", { name: error?.name }); return NextResponse.json({ error: "Could not start the video upload." }, { status: 503 }); }
});
