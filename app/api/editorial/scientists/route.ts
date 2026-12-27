import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";

export const dynamic = "force-dynamic";
const db = () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
};
const isAdmin = (req: NextRequest) => {
  const expected = process.env.PCELL_SCIENTIST_REVIEW_TOKEN || process.env.PCELL_OPPORTUNITY_REVIEW_TOKEN;
    const supplied = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!expected || !supplied) return false;
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
};

function slugFor(name: string, id: number) {
  const base = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64);
  return `${base || "scientist"}-${id}`;
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  try {
    const rows = await db()`
      SELECT id,display_name,headline,institution,country,bio,expertise,orcid,website_url,scholar_url,linkedin_url,
        verification_status,visibility,created_at
      FROM pcell_scientist_profiles
      WHERE verification_status IN ('pending','verified','rejected')
      ORDER BY CASE verification_status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ profiles: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Scientist moderation is unavailable." }, { status: 503 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  if (!req.headers.get("origin") || req.headers.get("origin") !== req.nextUrl.origin)
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(req.headers.get("content-length") || "0") > 2000)
    return NextResponse.json({ error: "Request too large." }, { status: 413 });
  try {
    const body: unknown = await readLimitedJsonBody(req, 2000);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
    const v = body as Record<string, unknown>;
    const id = Number(v.id);
    const action = v.action;
    if (!Number.isSafeInteger(id) || id < 1 || !["approve","reject"].includes(String(action)))
      return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
    const sql = db();
    if (action === "approve") {
      const current = await sql`SELECT id,display_name FROM pcell_scientist_profiles WHERE id=${id} AND verification_status='pending' LIMIT 1`;
      if (!current.length) return NextResponse.json({ error: "Profile not found or no longer pending." }, { status: 409 });
      const slug = slugFor(String(current[0].display_name), id);
      const rows = await sql`
        UPDATE pcell_scientist_profiles
        SET visibility='public',verification_status='verified',public_slug=${slug},updated_at=now()
        WHERE id=${id} AND verification_status='pending'
        RETURNING id,display_name,public_slug,visibility,verification_status
      `;
      if (!rows.length) return NextResponse.json({ error: "Profile changed during review." }, { status: 409 });
      return NextResponse.json({ profile: rows[0] }, { headers: { "Cache-Control": "no-store" } });
    }
    const rows = await sql`
      UPDATE pcell_scientist_profiles
      SET visibility='private',verification_status='rejected',updated_at=now()
      WHERE id=${id} AND verification_status='pending'
      RETURNING id,display_name,visibility,verification_status
    `;
    if (!rows.length) return NextResponse.json({ error: "Profile not found or no longer pending." }, { status: 409 });
    return NextResponse.json({ profile: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      if (error.code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (error.code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    return NextResponse.json({ error: "Scientist moderation action failed." }, { status: 503 });
  }
}
