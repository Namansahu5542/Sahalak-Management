import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { expireHelpRequests } from "@/app/lib/shops/help-request-expiry";

function authorized(request, secret) {
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  const providedDigest = createHash("sha256").update(provided).digest();
  const expectedDigest = createHash("sha256").update(secret).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

export async function POST(request) {
  const secret = process.env.HELP_REQUEST_EXPIRY_CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Help request expiry is not configured." }, { status: 503 });
  }
  if (!authorized(request, secret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const result = await expireHelpRequests();
    return NextResponse.json(result, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Help request expiry failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Help request expiry failed." }, { status: 500 });
  }
}
