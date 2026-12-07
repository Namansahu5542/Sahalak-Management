import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { cleanupExpiredWorkerDocuments } from "@/app/lib/worker/document-retention";

function authorized(request, secret) {
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  const providedDigest = createHash("sha256").update(provided).digest();
  const expectedDigest = createHash("sha256").update(secret).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

export async function POST(request) {
  const secret = process.env.WORKER_DOCUMENT_CLEANUP_CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Worker document cleanup is not configured." }, { status: 503 });
  }
  if (!authorized(request, secret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const result = await cleanupExpiredWorkerDocuments();
    return NextResponse.json(result, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Worker document cleanup failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Worker document cleanup failed." }, { status: 500 });
  }
}
