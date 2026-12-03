import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { sql } from "@/app/lib/db";
import { AdminActionError } from "@/app/lib/admin/shops";
import { deleteWorkerDocument, uploadWorkerDocument } from "@/app/lib/storage/worker-documents";
import { getStorageClient } from "@/app/lib/storage/shop-images";
import { validateWorkerDocument } from "@/app/lib/validation/worker-application";
import { isSameOrigin } from "@/app/lib/same-origin";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
async function getUserId(params) {
  const { userId } = await params;
  return z.uuid().safeParse(userId).success ? userId : null;
}

const getHandler = withRole(ROLES.ADMIN, async (_request, { params }) => {
  const userId = await getUserId(params);
  if (!userId) return json({ error: "Unknown worker." }, 404);
  try {
    const [worker] = await sql`select document_path from worker_profiles where user_id = ${userId} limit 1`;
    if (!worker?.documentPath) return json({ error: "No document is available." }, 404);
    const storage = getStorageClient().storage;
    const { data: bucket, error: bucketError } = await storage.getBucket("worker-documents");
    if (bucketError || !bucket || bucket.public !== false) return json({ error: "Document storage is unavailable or not private." }, 503);
    const { data, error } = await storage.from("worker-documents").createSignedUrl(worker.documentPath, 86400);
    if (error || !data?.signedUrl) return json({ error: "Could not open the document right now." }, 503);
    return json({ url: data.signedUrl });
  } catch {
    return json({ error: "Could not open the document right now." }, 503);
  }
});

const patchHandler = withRole(ROLES.ADMIN, async (request, { user, params }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const userId = await getUserId(params);
  if (!userId) return json({ error: "Unknown worker." }, 404);
  let form;
  try { form = await request.formData(); } catch { return json({ error: "Upload a document." }, 400); }
  const file = await validateWorkerDocument(form.get("document"));
  if (!file.ok) return json({ error: file.message }, file.status);
  const storage = getStorageClient().storage;
  const { data: bucket, error: bucketError } = await storage.getBucket("worker-documents");
  if (bucketError || !bucket || bucket.public !== false) return json({ error: "Document storage is unavailable or not private." }, 503);

  let uploaded;
  try {
    uploaded = await uploadWorkerDocument({ userId, bytes: file.bytes, contentType: file.contentType });
  } catch (error) {
    console.error("Worker document replacement upload failed", { name: error?.name, kind: error?.kind });
    return json({ error: "Could not store the document. Please try again." }, 503);
  }
  try {
    const previousPath = await sql.begin(async (tx) => {
      const [worker] = await tx`select status, document_path from worker_profiles where user_id = ${userId} for update`;
      if (!worker) throw new AdminActionError(404, "Unknown worker.");
      if (worker.status === "suspended") throw new AdminActionError(409, "Documents cannot be changed while this worker is suspended.");
      await tx`update worker_profiles set document_path = ${uploaded.path}, document_content_type = ${file.contentType}, document_size = ${file.size}, document_delete_after = case when reviewed_at is null then null else now() + interval '30 days' end, reviewed_by = case when status = 'approved' then ${user.id} else reviewed_by end, reviewed_at = case when status = 'approved' then now() else reviewed_at end where user_id = ${userId}`;
      await tx`insert into audit_log (actor_id, action, entity, entity_id, details) values (${user.id}, 'worker.document_replaced', 'worker', ${userId}, ${tx.json({ status: worker.status })})`;
      return worker.documentPath;
    });
    if (previousPath) await deleteWorkerDocument(previousPath);
    return json({ ok: true });
  } catch (error) {
    await deleteWorkerDocument(uploaded.path);
    if (error instanceof AdminActionError) return json({ error: error.message }, error.status);
    console.error("Worker document replacement failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not replace the document right now." }, 500);
  }
});

const deleteHandler = withRole(ROLES.ADMIN, async (request, { user, params }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);
  const userId = await getUserId(params);
  if (!userId) return json({ error: "Unknown worker." }, 404);
  try {
    const path = await sql.begin(async (tx) => {
      const [worker] = await tx`select status, document_path from worker_profiles where user_id = ${userId} for update`;
      if (!worker) throw new AdminActionError(404, "Unknown worker.");
      if (worker.status === "suspended") throw new AdminActionError(409, "Documents cannot be changed while this worker is suspended.");
      if (!worker.documentPath) throw new AdminActionError(404, "No document is available.");
      await tx`update worker_profiles set document_path = null, document_content_type = null, document_size = null, document_delete_after = null where user_id = ${userId}`;
      await tx`insert into audit_log (actor_id, action, entity, entity_id, details) values (${user.id}, 'worker.document_removed', 'worker', ${userId}, ${tx.json({ status: worker.status })})`;
      return worker.documentPath;
    });
    await deleteWorkerDocument(path);
    return json({ ok: true });
  } catch (error) {
    if (error instanceof AdminActionError) return json({ error: error.message }, error.status);
    console.error("Worker document removal failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not remove the document right now." }, 500);
  }
});

export async function GET(request, context) { return getHandler(request, context); }
export async function PATCH(request, context) { return patchHandler(request, context); }
export async function DELETE(request, context) { return deleteHandler(request, context); }
