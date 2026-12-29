import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const lang = req.nextUrl.searchParams.get("lang") === "fa" ? "fa" : "en";
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
    const response = NextResponse.redirect(new URL(`/${lang}/newsletter?confirmation=invalid`, req.url));
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return response;
  }
  const target = new URL(`/${lang}/newsletter/confirm`, req.url);
  target.searchParams.set("token", token);
  const response = NextResponse.redirect(target);
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return response;
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin || origin !== req.nextUrl.origin) return NextResponse.json({ message: "Invalid request." }, { status: 403, headers: noStore });

  let body: unknown;
  try {
    body = await readLimitedJsonBody(req, 2048);
  } catch (error) {
    const code = error instanceof Error && "code" in error ? error.code : null;
    return NextResponse.json(
      { message: code === "REQUEST_TOO_LARGE" ? "Request too large." : "Invalid request." },
      { status: code === "REQUEST_TOO_LARGE" ? 413 : 400, headers: noStore }
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "Invalid request." }, { status: 400, headers: noStore });
  }
  const token = typeof (body as Record<string, unknown>).token === "string" ? (body as Record<string, unknown>).token as string : "";
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token) || !process.env.DATABASE_URL) {
    return NextResponse.json({ message: "This confirmation link is invalid or expired." }, { status: 400, headers: noStore });
  }
  try {
    const hash = createHash("sha256").update(token).digest("hex");
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      UPDATE newsletter_subscribers
      SET status='active', confirmed_at=now(), confirmation_token_hash=NULL,
          confirmation_expires_at=NULL, updated_at=now()
      WHERE confirmation_token_hash=${hash} AND status='pending'
        AND confirmation_expires_at > now()
      RETURNING id
    `;
    return NextResponse.json(
      { message: rows.length ? "Your PCELL subscription is confirmed." : "This confirmation link is invalid or expired." },
      { status: rows.length ? 200 : 400, headers: noStore }
    );
  } catch (error) {
    console.error("[PCELL] Newsletter confirmation failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ message: "Confirmation is temporarily unavailable." }, { status: 503, headers: noStore });
  }
}
