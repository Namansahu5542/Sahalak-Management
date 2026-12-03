import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { sql } from "@/app/lib/db";
import { getStorageClient } from "@/app/lib/storage/shop-images";

const handler = withRole(ROLES.ADMIN, async (_request, { params }) => {
  const { userId } = await params;
  if (!z.uuid().safeParse(userId).success) {
    return NextResponse.json({ error: "Unknown worker." }, { status: 404 });
  }

  try {
    const [worker] = await sql`
      select document_path
      from worker_profiles
      where user_id = ${userId}
      limit 1`;

    if (!worker?.documentPath) {
      return NextResponse.json(
        { error: "No document is available." },
        { status: 404 }
      );
    }

    const storage = getStorageClient().storage;
    const { data: bucket, error: bucketError } =
      await storage.getBucket("worker-documents");

    // Never issue a worker-document link if the bucket is public or unknown.
    if (bucketError || !bucket || bucket.public !== false) {
      return NextResponse.json(
        { error: "Document storage is unavailable or not private." },
        { status: 503 }
      );
    }

    const { data, error } = await storage
      .from("worker-documents")
      .createSignedUrl(worker.documentPath, 86400);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: "Could not open the document right now." },
        { status: 503 }
      );
    }

    return NextResponse.json({ url: data.signedUrl });
  } catch {
    // Storage errors can contain sensitive paths or URLs; do not log them.
    return NextResponse.json(
      { error: "Could not open the document right now." },
      { status: 503 }
    );
  }
});

export async function GET(request, context) {
  const response = await handler(request, context);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
