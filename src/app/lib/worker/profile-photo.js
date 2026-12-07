import "server-only";
import { sql } from "@/app/lib/db";

export class WorkerProfilePhotoError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerProfilePhotoError";
    this.status = status;
  }
}

export async function getOwnWorkerProfilePhoto(userId) {
  const [profile] = await sql`
    select profile_photo_path as path
    from worker_profiles
    where user_id = ${userId}
    limit 1`;
  if (!profile) throw new WorkerProfilePhotoError(404, "Worker application not found.");
  return profile.path || null;
}

export async function saveWorkerProfilePhoto(userId, { path, size }) {
  return sql.begin(async (tx) => {
    const [profile] = await tx`
      select profile_photo_path as path
      from worker_profiles
      where user_id = ${userId}
      for update`;
    if (!profile) throw new WorkerProfilePhotoError(404, "Worker application not found.");

    await tx`
      update worker_profiles
      set profile_photo_path = ${path},
          profile_photo_content_type = 'image/webp',
          profile_photo_size = ${size},
          profile_photo_updated_at = now()
      where user_id = ${userId}`;
    return { previousPath: profile.path || null };
  });
}
