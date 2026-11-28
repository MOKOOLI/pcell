import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (p === "/" ) {
    const al = req.headers.get("accept-language") || "";
    const lang = al.toLowerCase().startsWith("en") ? "en" : "fa";
    return NextResponse.redirect(new URL(`/${lang}`, req.url));
  }
}
export const config = { matcher: ["/"] };
