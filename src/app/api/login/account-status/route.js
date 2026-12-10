import { NextResponse } from "next/server";
import { sql } from "@/app/lib/db";
import { checkRateLimit, getClientIp, rateLimitKey, tooManyRequests } from "@/app/lib/rate-limit";

const LIMITS = { ip: { limit: 10, windowSeconds: 10 * 60 }, email: { limit: 5, windowSeconds: 60 * 60 } };

function validOrigin(request) {
  const origin = request.headers.get("origin");
  try {
    return Boolean(origin) && new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function POST(request) {
  if (!validOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });

  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    const ipLimit = await checkRateLimit({ key: rateLimitKey("login-account-ip", getClientIp(request)), ...LIMITS.ip });
    if (!ipLimit.allowed) return tooManyRequests(ipLimit.retryAfterSeconds);
    const emailLimit = await checkRateLimit({ key: rateLimitKey("login-account-email", email), ...LIMITS.email });
    if (!emailLimit.allowed) return tooManyRequests(emailLimit.retryAfterSeconds);

    const [user] = await sql`select 1 as found from users where email = ${email} limit 1`;
    return NextResponse.json({ registered: Boolean(user) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Login account check failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "We could not check that account right now." }, { status: 503 });
  }
}
