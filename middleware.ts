import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (p === "/") {
    const al = req.headers.get("accept-language") || "";
    const lang = al.toLowerCase().startsWith("en") ? "en" : "fa";
    return NextResponse.redirect(new URL(`/${lang}`, req.url));
  }
  let editorialActor: string | null = null;
  let editorialRole: string | null = null;
  if (/^\/(fa|en)\/editorial(?:\/|$)/.test(p) || p.startsWith("/api/editorial") || p.startsWith("/api/newsletter/campaigns")) {
    const auth = req.headers.get("authorization") || "";
    let decoded = "";
    try { decoded = auth.startsWith("Basic ") ? atob(auth.slice(6)) : ""; } catch { decoded = ""; }
    const separator = decoded.indexOf(":");
    const suppliedUser = separator >= 0 ? decoded.slice(0, separator) : "";
    const suppliedPass = separator >= 0 ? decoded.slice(separator + 1) : "";
    let accounts: Array<{ username: string; password: string; role: string }> = [];
    const configured = process.env.PCELL_EDITORIAL_USERS;
    if (configured) {
      try {
        const parsed: unknown = JSON.parse(configured);
        if (Array.isArray(parsed)) accounts = parsed.filter((item): item is { username: string; password: string; role: string } =>
          Boolean(item && typeof item === "object" && typeof item.username === "string" &&
            item.username.length > 0 && typeof item.password === "string" &&
            item.password.length >= 16 && ["editor", "admin"].includes(item.role)));
      } catch { return new NextResponse("Editorial access configuration is invalid.", { status: 503 }); }
    } else {
      const user = process.env.PCELL_EDITORIAL_USER;
      const pass = process.env.PCELL_EDITORIAL_PASSWORD;
      if (user && pass) accounts = [{ username: user, password: pass, role: "admin" }];
    }
    if (!accounts.length) return new NextResponse("Editorial access is not configured.", { status: 503 });
    const account = accounts.find((item) => item.username === suppliedUser && item.password === suppliedPass);
    if (!account) return new NextResponse("Authentication required", {
      status: 401, headers: { "WWW-Authenticate": 'Basic realm="PCELL Editorial Studio", charset="UTF-8"' },
    });
    editorialActor = account.username;
    editorialRole = account.role;
  }
  const requestHeaders = new Headers(req.headers);
  if (editorialActor) requestHeaders.set("x-pcell-editorial-actor", editorialActor);
  else requestHeaders.delete("x-pcell-editorial-actor");
  if (editorialRole) requestHeaders.set("x-pcell-editorial-role", editorialRole);
  else requestHeaders.delete("x-pcell-editorial-role");
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (/^\/(fa|en)\/newsletter\/(confirm|unsubscribe)(?:\/|$)/.test(p)) {
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}
export const config = { matcher: ["/", "/fa/editorial/:path*", "/en/editorial/:path*", "/api/editorial/:path*", "/api/newsletter/campaigns", "/fa/newsletter/:path*", "/en/newsletter/:path*"] };
