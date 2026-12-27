import { NextRequest, NextResponse } from "next/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";
function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}
export async function GET() {
  try {
    const rows = await db()`
      SELECT q.id, q.status, q.editorial_title, q.source_summary, q.source_url,
        q.source_name, q.source_type, q.evidence_tier, q.discovered_at,
        q.review_note, n.company, n.tags, n.published_at
      FROM editorial_queue q
      JOIN news_items n ON n.id=q.news_item_id
      WHERE q.status IN ('pending_review','approved','rejected')
      ORDER BY q.discovered_at DESC LIMIT 150
    `;
    return NextResponse.json({ items: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL] Editorial queue load failed", error);
    return NextResponse.json({ error: "Editorial queue unavailable" }, { status: 503 });
  }
}
export async function PATCH(req: NextRequest) {
  const actor = req.headers.get("x-pcell-editorial-actor") || "editor";
  const origin = req.headers.get("origin");
  if (!origin || origin !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  if (Number(req.headers.get("content-length") || "0") > 6000) {
    return NextResponse.json({ error: "Request too large" }, { status: 413 });
  }
  try {
    const body: unknown = await readLimitedJsonBody(req, 6000);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid review action" }, { status: 400 });
    }
    const value = body as Record<string, unknown>;
    const id = Number(value.id);
    const status = value.status;
    const note = typeof value.note === "string" ? value.note.slice(0, 2000) : null;
    if (!Number.isSafeInteger(id) || id < 1 || typeof status !== "string" || !["approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid review action" }, { status: 400 });
    }
    const rows = await db()`
      UPDATE editorial_queue
      SET status=${status}, review_note=${note}, reviewed_at=now(),
          reviewed_by=${actor}, updated_at=now()
      WHERE id=${id} AND status='pending_review'
      RETURNING id, status
    `;
    if (!rows.length) return NextResponse.json({ error: "Item not pending or not found" }, { status: 409 });
    return NextResponse.json({ item: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Editorial review update failed", error);
    return NextResponse.json({ error: "Review action failed" }, { status: 503 });
  }
}
