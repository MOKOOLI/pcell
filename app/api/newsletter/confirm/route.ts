import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const lang = req.nextUrl.searchParams.get("lang") === "fa" ? "fa" : "en";
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token) || !process.env.DATABASE_URL) {
    return NextResponse.redirect(new URL(`/${lang}/newsletter?confirmation=invalid`, req.url));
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
    const state = rows.length ? "success" : "invalid";
    return NextResponse.redirect(new URL(`/${lang}/newsletter?confirmation=${state}`, req.url));
  } catch (error) {
    console.error("[PCELL] Newsletter confirmation failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.redirect(new URL(`/${lang}/newsletter?confirmation=error`, req.url));
  }
}
