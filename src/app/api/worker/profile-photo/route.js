import { NextResponse } from "next/server";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { checkRateLimit, rateLimitKey, tooManyRequests } from "@/app/lib/rate-limit";
import { isSameOrigin } from "@/app/lib/same-origin";
import { PhotoProcessingError, processPhoto } from "@/app/lib/images/process-photo";
import { ShopImageStorageError } from "@/app/lib/storage/shop-images";
import {
  deleteWorkerProfilePhoto,
  signWorkerProfilePhotoUrl,
  uploadWorkerProfilePhoto,
} from "@/app/lib/storage/worker-profile-photos";
import {
  WORKER_PROFILE_PHOTO_MAX_OUTPUT_BYTES,
  validateWorkerProfilePhoto,
} from "@/app/lib/validation/worker-profile-photo";
import {
  getOwnWorkerProfilePhoto,
  saveWorkerProfilePhoto,
  WorkerProfilePhotoError,
} from "@/app/lib/worker/profile-photo";

const HEADERS = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers: HEADERS });

export const GET = withRole(ROLES.USER, async (_request, { user }) => {
  try {
    const path = await getOwnWorkerProfilePhoto(user.id);
    const photoUrl = await signWorkerProfilePhotoUrl(path);
    return json({ hasPhoto: Boolean(path), photoUrl });
  } catch (error) {
    if (error instanceof WorkerProfilePhotoError) return json({ error: error.message }, error.status);
    console.error("Worker profile photo lookup failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not load your profile photo." }, 500);
  }
});

export const POST = withRole(ROLES.USER, async (request, { user }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);

  const limit = await checkRateLimit({
    key: rateLimitKey("worker-profile-photo-day", user.id),
    limit: 10,
    windowSeconds: 86_400,
  });
  if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds, "You have changed your profile photo too many times today.");

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return json({ error: "Choose a photo to upload." }, 400);
  }
  const validation = await validateWorkerProfilePhoto(formData.get("photo"));
  if (!validation.ok) return json({ error: validation.message }, validation.status);

  let processed;
  try {
    processed = await processPhoto(validation.bytes);
  } catch (error) {
    if (error instanceof PhotoProcessingError) {
      const message = error.reason === "too_large"
        ? "The processed photo must be 2 MB or smaller."
        : "This photo could not be opened. Choose a different image.";
      return json({ error: message }, 400);
    }
    console.error("Worker profile photo processing failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not process this photo." }, 500);
  }
  if (processed.size > WORKER_PROFILE_PHOTO_MAX_OUTPUT_BYTES) {
    return json({ error: "The processed photo must be 2 MB or smaller." }, 400);
  }

  let stored;
 try {
  stored = await uploadWorkerProfilePhoto({ userId: user.id, bytes: processed.bytes });
} catch (error) {
  console.error("Worker profile photo upload failed", {
    name: error?.name,
    kind: error?.kind,
    message: error?.message,
    cause: error?.cause,
    userId: user.id,
  });

  if (error instanceof ShopImageStorageError) {
    switch (error.kind) {
      case "configuration":
        return json({ error: "Photo storage is not configured correctly. Contact support." }, 503);
      case "too_large":
        return json({ error: "Photo is too large." }, 413);
      case "unavailable":
        return json({ error: "Storage is temporarily unavailable. Please retry." }, 503);
    }
  }
  return json({ error: "Could not store the photo. Please try again." }, 500);
}

  try {
    const { previousPath } = await saveWorkerProfilePhoto(user.id, { path: stored.path, size: processed.size });
    if (previousPath) await deleteWorkerProfilePhoto(previousPath);
    const photoUrl = await signWorkerProfilePhotoUrl(stored.path);
    return json({ hasPhoto: true, photoUrl, updated: true });
  } catch (error) {
    await deleteWorkerProfilePhoto(stored.path);
    if (error instanceof WorkerProfilePhotoError) return json({ error: error.message }, error.status);
    console.error("Worker profile photo save failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not save your profile photo." }, 500);
  }
});
