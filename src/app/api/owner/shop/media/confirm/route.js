import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/app/lib/db";
import { withRole, ROLES } from "@/app/lib/auth/require-role";
import { deleteShopMediaObject, downloadShopMedia, getShopMediaPublicUrl } from "@/app/lib/storage/shop-media";
import { MAX_GALLERY_VIDEO_BYTES, MAX_VIDEOS_PER_SHOP } from "@/app/lib/shops/dashboard-constants";

const schema = z.object({ path: z.string().min(10).max(300), contentType: z.enum(["video/mp4", "video/webm"]) });
function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }
function hasVideoSignature(bytes, type) { return type === "video/mp4" ? bytes.length > 12 && bytes.toString("ascii", 4, 8) === "ftyp" : bytes.length > 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])); }
export const POST = withRole([ROLES.OWNER], async (request, { user }) => {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !parsed.data.path.startsWith(`${user.id}/`) || parsed.data.path.slice(`${user.id}/`.length).includes("/")) return NextResponse.json({ error: "Invalid video upload." }, { status: 400 });
  const expectedExtension = parsed.data.contentType === "video/mp4" ? ".mp4" : ".webm";
  const fileName = parsed.data.path.slice(`${user.id}/`.length);
  if (!new RegExp(`^[0-9a-f-]{36}\\${expectedExtension}$`, "i").test(fileName)) return NextResponse.json({ error: "The video path or extension is invalid." }, { status: 400 });
  try {
    const bytes = await downloadShopMedia(parsed.data.path);
    if (!bytes.length || bytes.length > MAX_GALLERY_VIDEO_BYTES || !hasVideoSignature(bytes, parsed.data.contentType)) {
      await deleteShopMediaObject(parsed.data.path).catch(() => {});
      return NextResponse.json({ error: "The uploaded video is invalid or exceeds 20 MB." }, { status: 400 });
    }
    const [shop] = await sql`select id from shops where owner_id = ${user.id}`;
    if (!shop) { await deleteShopMediaObject(parsed.data.path).catch(() => {}); return NextResponse.json({ error: "Shop not found." }, { status: 404 }); }
    const row = await sql.begin(async (tx) => {
      await tx`select id from shops where id = ${shop.id} for update`;
      const [{ count }] = await tx`select count(*)::int as count from shop_media where shop_id = ${shop.id} and kind = 'video'`;
      if (count >= MAX_VIDEOS_PER_SHOP) throw Object.assign(new Error(`You can add up to ${MAX_VIDEOS_PER_SHOP} videos.`), { status: 409 });
      const url = getShopMediaPublicUrl(parsed.data.path);
      const [saved] = await tx`insert into shop_media (shop_id,kind,storage_path,url,content_type,size_bytes) values (${shop.id},'video',${parsed.data.path},${url},${parsed.data.contentType},${bytes.length}) returning id,kind,url,content_type,size_bytes,created_at`;
      await tx`insert into audit_log (actor_id,action,entity,entity_id,details) values (${user.id},'shop.media_added','shop',${shop.id},${tx.json({ kind: "video", size: bytes.length, path: parsed.data.path })})`;
      return saved;
    });
    return NextResponse.json({ media: row }, { status: 201 });
  } catch (error) {
    if (error.status) { await deleteShopMediaObject(parsed.data.path).catch(() => {}); return NextResponse.json({ error: error.message }, { status: error.status }); }
    console.error("Video confirmation failed", { name: error?.name });
    await deleteShopMediaObject(parsed.data.path).catch(() => {});
    return NextResponse.json({ error: "Could not confirm this video." }, { status: 500 });
  }
});
