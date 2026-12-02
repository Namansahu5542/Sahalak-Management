import "server-only";
import { randomUUID } from "node:crypto";
import { getStorageClient, ShopImageStorageError } from "@/app/lib/storage/shop-images";

const BUCKET = "shop-media";
const EXT = { "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm" };

export function makeShopMediaPath(ownerId, contentType) {
  const extension = EXT[contentType];
  if (!extension) throw new ShopImageStorageError("validation", "Unsupported gallery file type.");
  return `${ownerId}/${randomUUID()}.${extension}`;
}

export async function uploadShopMedia({ path, bytes, contentType }) {
  const { error } = await getStorageClient().storage.from(BUCKET).upload(path, bytes, {
    contentType, cacheControl: "31536000", upsert: false,
  });
  if (error) throw new ShopImageStorageError("upload", error.message);
  return getStorageClient().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export function getShopMediaPublicUrl(path) {
  return getStorageClient().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function createShopMediaUpload(ownerId, contentType) {
  const path = makeShopMediaPath(ownerId, contentType);
  const { data, error } = await getStorageClient().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data?.signedUrl || !data?.token) throw new ShopImageStorageError("upload", error?.message || "Could not create a signed upload.");
  return { path, signedUrl: data.signedUrl, token: data.token };
}

export async function downloadShopMedia(path) {
  const { data, error } = await getStorageClient().storage.from(BUCKET).download(path);
  if (error || !data) throw new ShopImageStorageError("upload", error?.message || "Uploaded media could not be verified.");
  return Buffer.from(await data.arrayBuffer());
}

export async function deleteShopMediaObject(path) {
  if (!path) return;
  const { error } = await getStorageClient().storage.from(BUCKET).remove([path]);
  if (error) throw new ShopImageStorageError("upload", error.message);
}
