import "server-only";
import sharp from "sharp";

const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;

export class PhotoProcessingError extends Error {
  constructor(reason) {
    super(reason);
    this.name = "PhotoProcessingError";
    this.reason = reason; // "unreadable" | "too_large"
  }
}

/**
 * Re-encodes an uploaded photo: applies the camera's rotation, drops ALL metadata (phone photos can carry
 * the exact GPS position, which could reveal a home address), caps the size at 1600 px, and saves WebP.
 */
export async function processPhoto(bytes) {
  for (const quality of [82, 68, 52]) {
    let result;
    try {
      result = await sharp(bytes, { limitInputPixels: 40_000_000 })
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new PhotoProcessingError("unreadable");
    }
    if (result.info.size <= MAX_OUTPUT_BYTES) {
      return { bytes: result.data, contentType: "image/webp", size: result.info.size };
    }
  }
  throw new PhotoProcessingError("too_large");
}