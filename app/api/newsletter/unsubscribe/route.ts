import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (Number(req.headers.get("content-length") || "0") > 1024) return NextResponse.json({ message: "Request too large." }, { status: 413 });
  const origin = req.headers.get("origin");
  if (!origin || origin !== req.nextUrl.origin) return NextResponse.json({ message: "Invalid request." }, { status: 403 });
  let body: { token?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ message: "Invalid request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  const token = typeof body.token === "string" ? body.token : "";
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token) || !process.env.DATABASE_URL) {
    return NextResponse.json({ message: "This unsubscribe link is invalid or expired." }, { status: 400 });
  }
  try {
    const hash = createHash("sha256").update(token).digest("hex");
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      UPDATE newsletter_subscribers
      SET status='unsubscribed', unsubscribed_at=COALESCE(unsubscribed_at, now()),
          confirmation_token_hash=NULL, confirmation_expires_at=NULL, updated_at=now()
      WHERE unsubscribe_token_hash=${hash}
      RETURNING id
    `;
    return NextResponse.json({ message: rows.length ? "You have been unsubscribed." : "This unsubscribe link is invalid or expired." }, { status: rows.length ? 200 : 404 });
  } catch (error) {
    console.error("[PCELL] Newsletter unsubscribe failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ message: "Unsubscribe service is temporarily unavailable." }, { status: 503 });
  }
}
