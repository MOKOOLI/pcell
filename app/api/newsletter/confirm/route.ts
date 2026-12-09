import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const lang = req.nextUrl.searchParams.get("lang") === "fa" ? "fa" : "en";
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
    return NextResponse.redirect(new URL(`/${lang}/newsletter?confirmation=invalid`, req.url));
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
  if (!origin || origin !== req.nextUrl.origin) return NextResponse.json({ message: "Invalid request." }, { status: 403 });
  let body: { token?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ message: "Invalid request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  const token = typeof body.token === "string" ? body.token : "";
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token) || !process.env.DATABASE_URL) {
    return NextResponse.json({ message: "This confirmation link is invalid or expired." }, { status: 400 });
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
    return NextResponse.json({ message: rows.length ? "Your PCELL subscription is confirmed." : "This confirmation link is invalid or expired." }, { status: rows.length ? 200 : 400 });
  } catch (error) {
    console.error("[PCELL] Newsletter confirmation failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ message: "Confirmation is temporarily unavailable." }, { status: 503 });
  }
}
