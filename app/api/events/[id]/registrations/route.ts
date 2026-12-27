import { createHash } from "node:crypto";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Context) {
  if (!req.headers.get("origin") || req.headers.get("origin") !== req.nextUrl.origin)
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  try {
    const body: unknown = await readLimitedJsonBody(req, 8000);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid registration." }, { status: 400 });
    const v = body as Record<string, unknown>;
    const fullName = typeof v.fullName === "string" ? v.fullName.trim().slice(0,160) : "";
    const email = typeof v.email === "string" ? v.email.trim().toLowerCase().slice(0,254) : "";
    const institution = typeof v.institution === "string" ? v.institution.trim().slice(0,200) : "";
    const country = typeof v.country === "string" ? v.country.trim().slice(0,120) : "";
    if (v.website) return NextResponse.json({ accepted: true }, { status: 202 });
    if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || v.consent !== true)
      return NextResponse.json({ error: "Name, valid email and consent are required." }, { status: 400 });
    if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Registration is temporarily unavailable." }, { status: 503 });
    const sql = neon(process.env.DATABASE_URL);
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const pepper = process.env.PCELL_RATE_LIMIT_SECRET || process.env.CRON_SECRET || process.env.DATABASE_URL;
    const ipHash = createHash("sha256").update(pepper + ":" + forwarded).digest("hex");
    const eventRows = await sql`SELECT title,description,modalities FROM pcell_events WHERE id=${Number(id)} AND status='published' LIMIT 1`;
    if (!eventRows.length || !isCgtRelevantEvent(eventRows[0])) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    const rows = await sql`SELECT pcell_register_event(${Number(id)},${fullName},${email},${institution || null},${country || null},TRUE,${ipHash}) AS result`;
    const result = String(rows[0]?.result || "");
    if (result === "already_registered") return NextResponse.json({ error: "This email is already registered for this event." }, { status: 409 });
    if (result === "waitlisted") return NextResponse.json({ accepted: true, status: "waitlisted" }, { status: 201, headers: { "Cache-Control": "no-store" } });
    if (result === "registered") return NextResponse.json({ accepted: true, status: "registered" }, { status: 201, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ error: "Registration could not be completed." }, { status: 400 });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      if (error.code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (error.code === "INVALID_JSON") return NextResponse.json({ error: "Invalid registration." }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "";
    if (/registration_closed/.test(message)) return NextResponse.json({ error: "Registration is closed." }, { status: 409 });
    if (/rate_limited/.test(message)) return NextResponse.json({ error: "Registration limit reached. Please try again later." }, { status: 429 });
    if (/event_unavailable/.test(message)) return NextResponse.json({ error: "This event is not available for registration." }, { status: 404 });
    console.error("[PCELL] Event registration failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Registration failed. Please try again later." }, { status: 503 });
  }
}
