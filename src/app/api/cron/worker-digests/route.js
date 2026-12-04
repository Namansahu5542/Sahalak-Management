import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { dispatchWorkerEmailDigests } from "@/app/lib/worker/email-digests";

function authorized(request, secret) {
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  const providedDigest = createHash("sha256").update(provided).digest();
  const expectedDigest = createHash("sha256").update(secret).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

export async function POST(request) {
  const secret = process.env.WORKER_DIGEST_CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Digest dispatch is not configured." }, { status: 503 });
  }
  if (!authorized(request, secret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const result = await dispatchWorkerEmailDigests();
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Worker digest dispatch failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Digest dispatch failed." }, { status: 500 });
  }
}
