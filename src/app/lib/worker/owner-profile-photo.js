import "server-only";
import { sql } from "@/app/lib/db";
import { signWorkerProfilePhotoUrl } from "@/app/lib/storage/worker-profile-photos";

export async function getWorkerProfilePhotoForOwner(workerId) {
  const [profile] = await sql`
    select profile_photo_path as path
    from worker_profiles
    where user_id = ${workerId}
    limit 1`;
  if (!profile) return { found: false, signedUrl: null };
  if (!profile.path) return { found: true, signedUrl: null };
  return { found: true, signedUrl: await signWorkerProfilePhotoUrl(profile.path) };
}
