import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const BUCKET_NAME = "worker-profile-photos";
const BUCKET_OPTIONS = {
  public: false,
  fileSizeLimit: 2 * 1024 * 1024,
  allowedMimeTypes: ["image/webp"],
};
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing SUPABASE_URL or a Supabase service key in the environment.");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: existing, error: lookupError } = await supabase.storage.getBucket(BUCKET_NAME);
if (lookupError && lookupError.statusCode !== "404") {
  console.error("Could not inspect worker profile photo bucket.", lookupError.statusCode || lookupError.name);
  process.exit(1);
}

const result = existing
  ? await supabase.storage.updateBucket(BUCKET_NAME, BUCKET_OPTIONS)
  : await supabase.storage.createBucket(BUCKET_NAME, BUCKET_OPTIONS);
if (result.error) {
  console.error("Could not configure worker profile photo bucket.", result.error.statusCode || result.error.name);
  process.exit(1);
}

const { data: bucket, error: verifyError } = await supabase.storage.getBucket(BUCKET_NAME);
if (verifyError || bucket?.public !== false) {
  console.error("Worker profile photo bucket must be private.", verifyError?.statusCode || "privacy check failed");
  process.exit(1);
}

const probeImage = await sharp({
  create: { width: 1, height: 1, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
}).webp().toBuffer();
const probePath = `_setup-check/${randomUUID()}.webp`;
const { error: uploadError } = await supabase.storage.from(BUCKET_NAME).upload(probePath, probeImage, {
  contentType: "image/webp",
  cacheControl: "0",
  upsert: false,
});
if (uploadError) {
  console.error("Worker profile photo bucket upload probe failed.", uploadError.statusCode || uploadError.name);
  process.exit(1);
}

try {
  const publicUrl = supabase.storage.from(BUCKET_NAME).getPublicUrl(probePath).data.publicUrl;
  const publicResponse = await fetch(publicUrl).catch(() => null);
  if (publicResponse?.ok) throw new Error("Public object access is enabled.");

  const { data: signed, error: signError } = await supabase.storage.from(BUCKET_NAME).createSignedUrl(probePath, 60);
  if (signError || !signed?.signedUrl) throw new Error("Could not create a short-lived signed URL.");
  const signedResponse = await fetch(signed.signedUrl).catch(() => null);
  if (!signedResponse?.ok) throw new Error("Signed URL probe did not return the image.");

  console.log("Worker profile photo bucket is private; upload and short-lived signed-link probes passed.");
} catch (error) {
  console.error("Worker profile photo bucket probe failed.", error.message);
  process.exitCode = 1;
} finally {
  const { error: cleanupError } = await supabase.storage.from(BUCKET_NAME).remove([probePath]);
  if (cleanupError) {
    console.error("Could not remove the temporary worker profile photo probe.", cleanupError.statusCode || cleanupError.name);
    process.exitCode = 1;
  }
}
