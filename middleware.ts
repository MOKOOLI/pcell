import { NextRequest, NextResponse } from "next/server";
import { authorizeEditorialRequest } from "@/lib/editorial-route-guard.mjs";

export function middleware(request: NextRequest) {
  const decision = authorizeEditorialRequest({
    pathname: request.nextUrl.pathname,
    headers: request.headers,
    configured: process.env.PCELL_EDITORIAL_ACCOUNTS,
    legacyUser: process.env.PCELL_EDITORIAL_USER,
    legacyPass: process.env.PCELL_EDITORIAL_PASS,
  });

  if (decision.kind === "public") return NextResponse.next();

  if (decision.kind === "unavailable") {
    const message = "Editorial access is not configured. Set PCELL_EDITORIAL_ACCOUNTS in the deployment environment.";
    return new NextResponse(message, {
      status: 503,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  if (decision.kind === "unauthorized") {
    const isApi = request.nextUrl.pathname.startsWith("/api/editorial");
    return new NextResponse(
      isApi ? JSON.stringify({ error: "Editorial authentication required." }) : "Editorial authentication required.",
      {
        status: 401,
        headers: {
          "Cache-Control": "no-store",
          "WWW-Authenticate": 'Basic realm="PCELL Editorial", charset="UTF-8"',
          ...(isApi ? { "Content-Type": "application/json; charset=utf-8" } : { "Content-Type": "text/plain; charset=utf-8" }),
        },
      },
    );
  }

  return NextResponse.next({ request: { headers: decision.headers } });
}

export const config = {
  matcher: [
    "/fa/editorial",
    "/fa/editorial/:path*",
    "/en/editorial",
    "/en/editorial/:path*",
    "/api/editorial",
    "/api/editorial/:path*",
  ],
};
