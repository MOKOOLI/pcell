import { NextRequest, NextResponse } from "next/server";
import { createTrustedEditorialHeaders, resolveEditorialAccount } from "@/lib/editorial-auth.mjs";

export function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (p === "/") {
    const al = req.headers.get("accept-language") || "";
    const lang = al.toLowerCase().startsWith("en") ? "en" : "fa";
    return NextResponse.redirect(new URL(`/${lang}`, req.url));
  }
  let editorialActor: string | null = null;
  let editorialRole: string | null = null;
  if (/^\/(fa|en)\/editorial(?:\/|$)/.test(p) || p.startsWith("/api/editorial") || p.startsWith("/api/entity-aliases") || p.startsWith("/api/newsletter/campaigns")) {
    const result = resolveEditorialAccount(
      process.env.PCELL_EDITORIAL_USERS,
      process.env.PCELL_EDITORIAL_USER,
      process.env.PCELL_EDITORIAL_PASSWORD,
      req.headers.get("authorization") || ""
    );
    if (result.kind === "invalid_config") {
      return new NextResponse("Editorial access configuration is invalid.", { status: 503 });
    }
    if (result.kind === "unconfigured") {
      return new NextResponse("Editorial access is not configured.", { status: 503 });
    }
    if (result.kind === "unauthorized") {
      return new NextResponse("Authentication required", {
        status: 401, headers: { "WWW-Authenticate": 'Basic realm="PCELL Editorial Studio", charset="UTF-8"' },
      });
    }
    editorialActor = result.account.username;
    editorialRole = result.account.role;
  }
  const requestHeaders = createTrustedEditorialHeaders(req.headers, editorialActor && editorialRole ? { username: editorialActor, role: editorialRole as "editor" | "admin" } : null);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (/^\/(fa|en)\/newsletter\/(confirm|unsubscribe)(?:\/|$)/.test(p)) {
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}
export const config = { matcher: ["/", "/fa/editorial/:path*", "/en/editorial/:path*", "/api/editorial/:path*", "/api/entity-aliases", "/api/newsletter/campaigns", "/fa/newsletter/:path*", "/en/newsletter/:path*"] };
