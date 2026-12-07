import "server-only";
import { randomUUID } from "node:crypto";
import { ShopImageStorageError, getStorageClient } from "@/app/lib/storage/shop-images";

export const WORKER_PROFILE_PHOTO_BUCKET = "worker-profile-photos";
export const WORKER_PROFILE_PHOTO_LINK_SECONDS = 300;
const bucket = () => getStorageClient().storage.from(WORKER_PROFILE_PHOTO_BUCKET);

export async function uploadWorkerProfilePhoto({ userId, bytes }) {
  const path = `${userId}/${randomUUID()}.webp`;
  try {
    const { error } = await bucket().upload(path, bytes, {
      contentType: "image/webp",
      cacheControl: "0",
      upsert: false,
    });
    if (error) throw new ShopImageStorageError("upload", error.message || "Photo upload failed.");
    return { path };
  } catch (error) {
    if (error instanceof ShopImageStorageError) throw error;
    throw new ShopImageStorageError("upload", error?.message || "Storage request failed.");
  }
}

export async function deleteWorkerProfilePhoto(path) {
  if (!path) return true;
  try {
    const { error } = await bucket().remove([path]);
    if (error) {
      console.error("Could not remove replaced worker profile photo", { code: error.statusCode });
      return false;
    }
    return true;
  } catch (error) {
    console.error("Could not remove replaced worker profile photo", { name: error?.name, code: error?.code });
    return false;
  }
}

export async function signWorkerProfilePhotoUrl(path) {
  if (!path) return null;
  try {
    const { data, error } = await bucket().createSignedUrl(path, WORKER_PROFILE_PHOTO_LINK_SECONDS);
    if (error || !data?.signedUrl) {
      console.error("Could not sign worker profile photo", { code: error?.statusCode });
      return null;
    }
    return data.signedUrl;
  } catch (error) {
    console.error("Could not sign worker profile photo", { name: error?.name, code: error?.code });
    return null;
  }
}
