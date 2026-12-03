// Creates the worker-documents bucket (PRIVATE)
// Run with: node --env-file=.env.local script/ensure-worker-documents-bucket.mjs
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const BUCKET_NAME = "worker-documents";
const BUCKET_OPTIONS = {
  public: false,
  fileSizeLimit: 5 * 1024 * 1024, // 5 MB
  allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
};

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// 1x1 pixel PNG for testing
const probeImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pS8AAAAASUVORK5CYII=",
  "base64",
);

function fail(message, detail) {
  console.error(`❌ ${message}`, detail ?? "");
  process.exit(1);
}

console.log(`Checking bucket: ${BUCKET_NAME}...`);

// Check if bucket exists
const { data: existing, error: lookupError } = await supabase.storage.getBucket(BUCKET_NAME);

if (lookupError && lookupError.statusCode !== "404") {
  fail(`Could not inspect bucket ${BUCKET_NAME}.`, lookupError.message || lookupError.statusCode);
}

// Create or update the bucket
const result = existing
  ? await supabase.storage.updateBucket(BUCKET_NAME, BUCKET_OPTIONS)
  : await supabase.storage.createBucket(BUCKET_NAME, BUCKET_OPTIONS);

if (result.error) {
  fail(`Could not configure bucket ${BUCKET_NAME}.`, result.error.message || result.error.statusCode);
}

console.log(existing ? `✓ Updated bucket ${BUCKET_NAME}` : `✓ Created bucket ${BUCKET_NAME}`);

// Verify the bucket is private
const { data: verified, error: verifyError } = await supabase.storage.getBucket(BUCKET_NAME);
if (verifyError || verified?.public !== false) {
  fail(`Bucket ${BUCKET_NAME} must be PRIVATE but verification failed.`, verifyError?.message);
}

console.log(`✓ Verified bucket is PRIVATE`);

// Test upload
const probePath = `_setup-check/${randomUUID()}.png`;
const { error: uploadError } = await supabase.storage
  .from(BUCKET_NAME)
  .upload(probePath, probeImage, { contentType: "image/png", upsert: false });

if (uploadError) {
  fail(`Upload test failed in ${BUCKET_NAME}.`, uploadError.message || uploadError.statusCode);
}

console.log(`✓ Upload test passed`);

// Verify privacy: public URL should NOT work
const publicAddress = `${url}/storage/v1/object/public/${BUCKET_NAME}/${probePath}`;
const publicResponse = await fetch(publicAddress).catch(() => null);

if (publicResponse?.ok) {
  await supabase.storage.from(BUCKET_NAME).remove([probePath]);
  fail(`Bucket ${BUCKET_NAME} is serving files publicly but must be PRIVATE!`);
}

console.log(`✓ Public URL correctly blocked`);

// Verify signed URLs work
const { data: signed, error: signError } = await supabase.storage
  .from(BUCKET_NAME)
  .createSignedUrl(probePath, 60);

if (signError || !signed?.signedUrl) {
  fail(`Could not create signed URL in ${BUCKET_NAME}.`, signError?.message || signError?.statusCode);
}

const signedResponse = await fetch(signed.signedUrl).catch(() => null);
if (!signedResponse?.ok) {
  fail(`Signed URL did not work in ${BUCKET_NAME}.`);
}

console.log(`✓ Signed URL works correctly`);

// Cleanup
const { error: cleanupError } = await supabase.storage.from(BUCKET_NAME).remove([probePath]);
if (cleanupError) {
  console.warn(`⚠️  Could not remove test file ${probePath}:`, cleanupError.message);
} else {
  console.log(`✓ Cleanup successful`);
}

console.log(`\n✅ Bucket "${BUCKET_NAME}" is ready for worker document uploads!`);
console.log(`   - Privacy: PRIVATE (accessible only via signed URLs)`);
console.log(`   - Max file size: 5 MB`);
console.log(`   - Allowed types: JPEG, PNG, WebP, PDF\n`);
