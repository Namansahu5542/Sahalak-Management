import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { sql } from "@/app/lib/db";
import { withRole, ROLES } from "@/app/lib/auth/require-role";
import { processPhoto, PhotoProcessingError } from "@/app/lib/images/process-photo";
import { deleteShopMediaObject, uploadShopMedia } from "@/app/lib/storage/shop-media";
import { MAX_GALLERY_PHOTO_BYTES, MAX_PHOTOS_PER_SHOP } from "@/app/lib/shops/dashboard-constants";

const photoSchema = z.object({ kind: z.literal("image"), contentType: z.enum(["image/jpeg", "image/png", "image/webp"]) });
function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }
function signature(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export const POST = withRole([ROLES.OWNER], async (request, { user }) => {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_GALLERY_PHOTO_BYTES + 1024 * 1024) return NextResponse.json({ error: "Photos must be 5 MB or smaller." }, { status: 413 });
  let form;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Choose a photo file and try again." }, { status: 400 }); }
  try {
    const file = form.get("file");
    const parsed = photoSchema.safeParse({ kind: form.get("kind"), contentType: file?.type });
    if (!parsed.success || !(file instanceof File)) return NextResponse.json({ error: "Choose a JPG, PNG, or WebP photo." }, { status: 400 });
    if (!file.size || file.size > MAX_GALLERY_PHOTO_BYTES) return NextResponse.json({ error: "Photos must be 5 MB or smaller." }, { status: 400 });
    const raw = Buffer.from(await file.arrayBuffer());
    if (signature(raw) !== file.type) return NextResponse.json({ error: "The photo contents do not match the selected file type." }, { status: 400 });
    const image = await processPhoto(raw);
    const [shop] = await sql`select id from shops where owner_id = ${user.id}`;
    if (!shop) return NextResponse.json({ error: "Set up your shop before adding gallery media." }, { status: 404 });
    const inserted = await sql.begin(async (tx) => {
      await tx`select id from shops where id = ${shop.id} for update`;
      const [{ count }] = await tx`select count(*)::int as count from shop_media where shop_id = ${shop.id} and kind = 'image'`;
      if (count >= MAX_PHOTOS_PER_SHOP) throw Object.assign(new Error(`You can add up to ${MAX_PHOTOS_PER_SHOP} photos.`), { status: 409 });
      const path = `${user.id}/${randomUUID()}.webp`;
      const url = await uploadShopMedia({ path, bytes: image.bytes, contentType: "image/webp" });
      try {
        const [row] = await tx`insert into shop_media (shop_id,kind,storage_path,url,content_type,size_bytes) values (${shop.id},'image',${path},${url},'image/webp',${image.size}) returning id,kind,url,content_type,size_bytes,created_at`;
        await tx`insert into audit_log (actor_id,action,entity,entity_id,details) values (${user.id},'shop.media_added','shop',${shop.id},${tx.json({ kind: "image", size: image.size, path })})`;
        return { ...row, storagePath: path };
      } catch (error) { await deleteShopMediaObject(path).catch(() => {}); throw error; }
    });
    return NextResponse.json({ media: inserted }, { status: 201 });
  } catch (error) {
    if (error.status) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof PhotoProcessingError) return NextResponse.json({ error: "This photo could not be processed. Choose another image." }, { status: 400 });
    console.error("Owner gallery photo upload failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not save this photo. Please try again." }, { status: 500 });
  }
});
