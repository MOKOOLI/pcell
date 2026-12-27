import { createHash } from "node:crypto";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Context) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ questions: [] });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const event = await sql`SELECT title,description,modalities FROM pcell_events WHERE id=${Number(id)} AND status='published' LIMIT 1`;
    if (!event.length || !isCgtRelevantEvent(event[0])) return NextResponse.json({ questions: [] }, { headers: { "Cache-Control": "no-store" } });
    const rows = await sql`SELECT id, display_name, question, answer, answered_at FROM pcell_event_questions WHERE event_id=${Number(id)} AND status IN ('approved','answered') ORDER BY created_at ASC LIMIT 100`;
    return NextResponse.json({ questions: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Questions are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(req: NextRequest, { params }: Context) {
  if (!req.headers.get("origin") || req.headers.get("origin") !== req.nextUrl.origin)
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  try {
    const body: unknown = await readLimitedJsonBody(req, 8000);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid question." }, { status: 400 });
    const v = body as Record<string, unknown>;
    if (v.website) return NextResponse.json({ accepted: true }, { status: 202 });
    const question = typeof v.question === "string" ? v.question.trim().slice(0,2000) : "";
    const displayName = typeof v.displayName === "string" ? v.displayName.trim().slice(0,120) : "";
    const anonymous = v.anonymous === true;
    if (question.length < 10) return NextResponse.json({ error: "Please enter a question of at least 10 characters." }, { status: 400 });
    if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Questions are temporarily unavailable." }, { status: 503 });
    const sql = neon(process.env.DATABASE_URL);
    const event = await sql`SELECT id,title,description,modalities FROM pcell_events WHERE id=${Number(id)} AND status='published' LIMIT 1`;
    if (!event.length || !isCgtRelevantEvent(event[0])) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const pepper = process.env.PCELL_RATE_LIMIT_SECRET || process.env.CRON_SECRET || process.env.DATABASE_URL;
    const ipHash = createHash("sha256").update(pepper + ":" + forwarded).digest("hex");
    const recent = await sql`SELECT count(*)::int AS count FROM pcell_event_questions WHERE event_id=${Number(id)} AND submitter_ip_hash=${ipHash} AND created_at > now()-interval '24 hours'`;
    if (Number(recent[0]?.count || 0) >= 5) return NextResponse.json({ error: "Question limit reached. Please try again tomorrow." }, { status: 429 });
    await sql`INSERT INTO pcell_event_questions(event_id,display_name,question,is_anonymous,submitter_ip_hash) VALUES(${Number(id)},${anonymous ? null : displayName || null},${question},${anonymous},${ipHash})`;
    return NextResponse.json({ accepted: true, status: "pending_review" }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Event question submission failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Question submission failed." }, { status: 503 });
  }
}
