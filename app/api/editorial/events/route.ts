import { NextRequest, NextResponse } from "next/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";
function database() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}
function isAdmin(req: NextRequest) {
  return req.headers.get("x-pcell-editorial-role") === "admin";
}
export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  try {
    const rows = await database()`
      SELECT id,title,description,organizer,organizer_email,start_at,end_at,timezone,event_format,
        venue,country,modalities,event_url,registration_url,meeting_url,recording_url,status,
        submitted_by_email,created_at
      FROM pcell_events
      WHERE status IN ('pending_review','published','rejected')
      ORDER BY CASE status WHEN 'pending_review' THEN 0 ELSE 1 END, created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ events: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL] Event moderation load failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Event moderation is unavailable." }, { status: 503 });
  }
}
export async function PATCH(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  if (!req.headers.get("origin") || req.headers.get("origin") !== req.nextUrl.origin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(req.headers.get("content-length") || "0") > 3000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  try {
    const body: unknown = await readLimitedJsonBody(req, 3000);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
    const v = body as Record<string, unknown>;
    const id = Number(v.id);
    const status = v.status;
    const actor = req.headers.get("x-pcell-editorial-actor") || "admin";
    if (!Number.isSafeInteger(id) || id < 1 || !["published","rejected","cancelled"].includes(String(status))) return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
    const rows = await database()`
      UPDATE pcell_events
      SET status=${status as string}, reviewed_at=now(), reviewed_by=${actor},
          review_note=${typeof v.note === "string" ? v.note.slice(0,1000) : null}, updated_at=now()
      WHERE id=${id} AND status IN ('pending_review','published')
      RETURNING id,status
    `;
    if (!rows.length) return NextResponse.json({ error: "Event not found or no longer reviewable." }, { status: 409 });
    return NextResponse.json({ event: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Event moderation action failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Moderation action failed." }, { status: 503 });
  }
}
