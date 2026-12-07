export const WORKER_PROFILE_PHOTO_MAX_INPUT_BYTES = 5 * 1024 * 1024;
export const WORKER_PROFILE_PHOTO_MAX_OUTPUT_BYTES = 2 * 1024 * 1024;

function startsWith(bytes, signature, offset = 0) {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

export function detectWorkerProfilePhotoType(bytes) {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  return null;
}

export async function validateWorkerProfilePhoto(file) {
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return { ok: false, status: 400, message: "Choose a face photo to upload." };
  }
  if (file.size < 1) return { ok: false, status: 400, message: "The photo is empty." };
  if (file.size > WORKER_PROFILE_PHOTO_MAX_INPUT_BYTES) {
    return { ok: false, status: 413, message: "Choose a photo that is 5 MB or smaller." };
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length < 1) return { ok: false, status: 400, message: "The photo is empty." };
  if (bytes.length > WORKER_PROFILE_PHOTO_MAX_INPUT_BYTES) {
    return { ok: false, status: 413, message: "Choose a photo that is 5 MB or smaller." };
  }
  const contentType = detectWorkerProfilePhotoType(bytes);
  if (!contentType) {
    return { ok: false, status: 415, message: "Use a JPEG, PNG or WebP photo." };
  }

  return { ok: true, bytes, contentType };
}
