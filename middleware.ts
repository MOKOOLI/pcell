import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (p === "/") {
    const al = req.headers.get("accept-language") || "";
    const lang = al.toLowerCase().startsWith("en") ? "en" : "fa";
    return NextResponse.redirect(new URL(`/${lang}`, req.url));
  }
  if (/^\/(fa|en)\/editorial(?:\/|$)/.test(p) || p.startsWith("/api/editorial") || p.startsWith("/api/newsletter/campaigns")) {
    const user = process.env.PCELL_EDITORIAL_USER;
    const pass = process.env.PCELL_EDITORIAL_PASSWORD;
    if (!user || !pass) return new NextResponse("Editorial access is not configured.", { status: 503 });
    const auth = req.headers.get("authorization") || "";
    const expected = "Basic " + btoa(`${user}:${pass}`);
    if (auth !== expected) {
      return new NextResponse("Authentication required", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="PCELL Editorial Studio", charset="UTF-8"' },
      });
    }
  }
  const response = NextResponse.next();
  if (/^\/(fa|en)\/newsletter\/(confirm|unsubscribe)(?:\/|$)/.test(p)) {
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}
export const config = { matcher: ["/", "/fa/editorial/:path*", "/en/editorial/:path*", "/api/editorial/:path*", "/api/newsletter/campaigns", "/fa/newsletter/:path*", "/en/newsletter/:path*"] };
