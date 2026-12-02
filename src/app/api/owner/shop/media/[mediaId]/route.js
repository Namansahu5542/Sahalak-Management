import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/app/lib/db";
import { withRole, ROLES } from "@/app/lib/auth/require-role";
import { deleteShopMediaObject } from "@/app/lib/storage/shop-media";

function sameOrigin(request) { try { return Boolean(request.headers.get("origin")) && new URL(request.headers.get("origin")).host === new URL(request.url).host; } catch { return false; } }
export const DELETE = withRole([ROLES.OWNER], async (request, { user, params }) => {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const { mediaId } = await params;
  const id = z.uuid().safeParse(mediaId);
  if (!id.success) return NextResponse.json({ error: "Gallery item not found." }, { status: 404 });
  const [shop] = await sql`select id from shops where owner_id = ${user.id}`;
  if (!shop) return NextResponse.json({ error: "Shop not found." }, { status: 404 });
  const [media] = await sql.begin(async (tx) => {
    await tx`select id from shops where id = ${shop.id} for update`;
    const [item] = await tx`delete from shop_media where id = ${id.data} and shop_id = ${shop.id} returning storage_path, kind, size_bytes`;
    if (item) await tx`insert into audit_log (actor_id,action,entity,entity_id,details) values (${user.id},'shop.media_removed','shop',${shop.id},${tx.json({ kind: item.kind, size: item.sizeBytes, path: item.storagePath })})`;
    return [item];
  });
  if (!media) return NextResponse.json({ error: "Gallery item not found." }, { status: 404 });
  try { await deleteShopMediaObject(media.storagePath); }
  catch (error) { console.error("Gallery object cleanup failed", { name: error?.name, path: media.storagePath }); }
  return NextResponse.json({ ok: true });
});
