// Creates or aligns the Storage buckets and verifies them:
//   shop-images   PUBLIC   shop front photos shown to customers
//   shop-private  PRIVATE  owner-at-shop photos, readable only through short-lived signed links
//   shop-media    PUBLIC   owner gallery photos and videos
//   node --env-file=.env.local script/ensure-shop-image-bucket.mjs
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const common = { fileSizeLimit: 2 * 1024 * 1024, allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"] };
const buckets = [
  { name: "shop-images", options: { public: true, ...common } },
  { name: "shop-private", options: { public: false, ...common } },
  { name: "shop-media", options: { public: true, fileSizeLimit: 20 * 1024 * 1024, allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"] } },
];

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing SUPABASE_URL or server-side Supabase service key.");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const probeImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pS8AAAAASUVORK5CYII=",
  "base64",
);

function fail(message, detail) {
  console.error(message, detail ?? "");
  process.exit(1);
}

for (const { name, options } of buckets) {
  const { data: existing, error: lookupError } = await supabase.storage.getBucket(name);
  if (lookupError && lookupError.statusCode !== "404") fail(`Could not inspect bucket ${name}.`, lookupError.statusCode || lookupError.name);

  const result = existing
    ? await supabase.storage.updateBucket(name, options)
    : await supabase.storage.createBucket(name, options);
  if (result.error) fail(`Could not configure bucket ${name}.`, result.error.statusCode || result.error.name);

  const { data: verified, error: verifyError } = await supabase.storage.getBucket(name);
  if (verifyError || Boolean(verified?.public) !== options.public) {
    fail(`Bucket ${name} settings could not be verified (expected public = ${options.public}).`, verifyError?.statusCode);
  }

  const probePath = `_setup-check/${randomUUID()}.png`;
  const { error: uploadError } = await supabase.storage.from(name).upload(probePath, probeImage, { contentType: "image/png", upsert: false });
  if (uploadError) fail(`Bucket ${name} exists but upload verification failed.`, uploadError.statusCode || uploadError.name);

  if (!options.public) {
    // Prove privacy: the plain public address must NOT serve the file, but a signed link must.
    const publicAddress = `${url}/storage/v1/object/public/${name}/${probePath}`;
    const publicResponse = await fetch(publicAddress).catch(() => null);
    if (publicResponse?.ok) {
      await supabase.storage.from(name).remove([probePath]);
      fail(`Bucket ${name} is serving files publicly. It must be private.`);
    }
    const { data: signed, error: signError } = await supabase.storage.from(name).createSignedUrl(probePath, 60);
    if (signError || !signed?.signedUrl) fail(`Could not create a signed link in ${name}.`, signError?.statusCode || signError?.name);
    const signedResponse = await fetch(signed.signedUrl).catch(() => null);
    if (!signedResponse?.ok) fail(`The signed link for ${name} did not work.`);
  }

  const { error: cleanupError } = await supabase.storage.from(name).remove([probePath]);
  if (cleanupError) fail(`Upload check passed in ${name}, but the temporary probe file could not be removed.`, cleanupError.statusCode || cleanupError.name);

  console.info(`Configured ${name} (${options.public ? "public" : "private"}); upload and delete verified${options.public ? "" : "; public address blocked and signed link works"}.`);
}
