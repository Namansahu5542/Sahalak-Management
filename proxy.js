import { NextResponse } from "next/server";
import { proxy as auth } from "@/app/lib/auth/proxy";

// Navigation convenience only: signed-out visitors go to login. The real access checks
// are requireRole / withRole inside each page and API route.
export default auth((request) => {
  const path = request.nextUrl.pathname;
  const isProtected =
    path.startsWith("/owner/setup") ||
    path.startsWith("/owner/dashboard") ||
    path.startsWith("/worker/dashboard") ||
    path.startsWith("/dashboard") ||
    path.startsWith("/admin");

  if (isProtected && !request.auth) {
    const loginUrl = new URL("/choose-role/login", request.url);
    loginUrl.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(loginUrl);
  }
});

export const config = {
  matcher: ["/owner/setup/:path*", "/dashboard/:path*", "/owner/dashboard/:path*", "/worker/dashboard/:path*", "/admin/:path*"],
};