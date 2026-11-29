import "server-only";
import { randomUUID } from "node:crypto";
import { ShopImageStorageError, getStorageClient } from "@/app/lib/storage/shop-images";

// PRIVATE bucket: files are not reachable by URL. Only the server (service key) can read them, and an
// admin sees a photo through a short-lived signed link created while the admin page renders.
export const OWNER_PHOTO_BUCKET = "shop-private";
export const SIGNED_URL_SECONDS = 300;

export async function uploadOwnerPhoto({ ownerId, bytes, contentType }) {
  if (contentType !== "image/webp") throw new ShopImageStorageError("validation", "Unsupported image type.");
  const path = `${ownerId}/${randomUUID()}.webp`;
  let error;
  try {
    ({ error } = await getStorageClient().storage.from(OWNER_PHOTO_BUCKET).upload(path, bytes, {
      contentType,
      cacheControl: "0",
      upsert: false,
    }));
  } catch (uploadError) {
    throw new ShopImageStorageError("upload", uploadError?.message || "Storage request failed.");
  }
  if (error) throw new ShopImageStorageError("upload", error.message);
  return { path };
}

export async function deleteOwnerPhoto(path) {
  if (!path) return;
  const { error } = await getStorageClient().storage.from(OWNER_PHOTO_BUCKET).remove([path]);
  if (error) console.error("Could not delete owner photo", error.message);
}

/** Map of storage path -> signed URL (valid for a few minutes). A path that cannot be signed is left out. */
export async function signOwnerPhotoUrls(paths, expiresInSeconds = SIGNED_URL_SECONDS) {
  const urls = new Map();
  const wanted = [...new Set(paths.filter(Boolean))];
  if (wanted.length === 0) return urls;

  const { data, error } = await getStorageClient().storage.from(OWNER_PHOTO_BUCKET).createSignedUrls(wanted, expiresInSeconds);
  if (error) {
    console.error("Could not sign owner photo links", error.message);
    return urls;
  }
  for (const item of data ?? []) {
    if (item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
  }
  return urls;
}