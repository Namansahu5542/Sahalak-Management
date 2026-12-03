import "server-only";
import { randomUUID } from "node:crypto";
import { ShopImageStorageError, getStorageClient } from "@/app/lib/storage/shop-images";
import { WORKER_DOCUMENT_TYPES } from "@/app/lib/validation/worker-application";

// PRIVATE bucket. Never make it public. Provision it with script/ensure-shop-image-bucket.mjs.
export const WORKER_DOCUMENT_BUCKET = "worker-documents";

// Admin viewing links live exactly 24 hours (86,400 s). This is deliberately NOT the 300 s used for
// owner photos, and it must never be raised.
export const WORKER_DOCUMENT_LINK_SECONDS = 86_400;

const bucket = () => getStorageClient().storage.from(WORKER_DOCUMENT_BUCKET);

/** Stores an already-validated document at a server-generated path. The original file name is never used. */
export async function uploadWorkerDocument({ userId, bytes, contentType }) {
  const extension = WORKER_DOCUMENT_TYPES[contentType];
  if (!extension) throw new ShopImageStorageError("validation", "Unsupported document type.");
  
  const path = `${userId}/${randomUUID()}.${extension}`;
  
  try {
    const client = getStorageClient();
    const { data, error } = await client.storage
      .from(WORKER_DOCUMENT_BUCKET)
      .upload(path, bytes, { 
        contentType, 
        cacheControl: "0", 
        upsert: false 
      });
    
    if (error) {
      console.error("Worker document upload error:", { 
        message: error.message, 
        statusCode: error.statusCode,
        name: error.name 
      });
      throw new ShopImageStorageError("upload", error.message || "Upload failed");
    }
    
    return { path };
  } catch (error) {
    // Re-throw ShopImageStorageError as-is
    if (error instanceof ShopImageStorageError) throw error;
    
    // Wrap unexpected errors
    console.error("Unexpected upload error:", error);
    throw new ShopImageStorageError("upload", error?.message || "Storage request failed.");
  }
}

/**
 * Deleting the object is the only way to make an already-issued signed link stop working.
 * Returns true when the object is gone; callers decide whether a failure matters.
 */
export async function deleteWorkerDocument(path) {
  if (!path) return true;
  const { error } = await bucket().remove([path]);
  if (error) {
    console.error("Could not delete worker document", error.message);
    return false;
  }
  return true;
}

/**
 * ADMIN ONLY: the caller must already have passed withRole(ROLES.ADMIN) / requireRole("admin").
 * Create the link on the server when the admin opens a worker's page, send it with
 * `Cache-Control: private, no-store`, and never store or log the URL.
 */
export async function signWorkerDocumentUrl(path) {
  if (!path) return null;
  const { data, error } = await bucket().createSignedUrl(path, WORKER_DOCUMENT_LINK_SECONDS);
  if (error || !data?.signedUrl) {
    console.error("Could not sign worker document link", error?.message);
    return null;
  }
  return data.signedUrl;
}