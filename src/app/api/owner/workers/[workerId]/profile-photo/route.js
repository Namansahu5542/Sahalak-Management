import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { getWorkerProfilePhotoForOwner } from "@/app/lib/worker/owner-profile-photo";

const headers = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
const idSchema = z.uuid();

export const GET = withRole(ROLES.OWNER, async (_request, { params }) => {
  const { workerId } = await params;
  const id = idSchema.safeParse(workerId);
  if (!id.success) return json({ error: "Invalid worker." }, 400);
  try {
    const photo = await getWorkerProfilePhotoForOwner(id.data);
    if (!photo.found) return json({ error: "Worker profile not found." }, 404);
    return json({ signedUrl: photo.signedUrl });
  } catch (error) {
    console.error("Owner worker profile photo lookup failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not load this worker's photo." }, 500);
  }
});
