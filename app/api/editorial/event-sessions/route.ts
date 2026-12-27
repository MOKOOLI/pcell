import { NextRequest, NextResponse } from "next/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";
const TYPES = ["keynote", "talk", "panel", "workshop", "qa", "networking", "break"];
const STATUSES = ["draft", "published", "live", "completed", "cancelled"];

function database() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}
function isAdmin(req: NextRequest) {
  return req.headers.get("x-pcell-editorial-role") === "admin";
}
function validOrigin(req: NextRequest) {
  return Boolean(req.headers.get("origin")) && req.headers.get("origin") === req.nextUrl.origin;
}
function parseId(value: string | null) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
function validText(value: unknown, max: number, min = 0): value is string {
  return typeof value === "string" && value.trim().length >= min && value.length <= max;
}
function validUrl(value: unknown) {
  if (value === undefined || value === null || value === "") return true;
  if (typeof value !== "string" || value.length > 2000) return false;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function parseSession(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const v = body as Record<string, unknown>;
  if (!validText(v.title, 240, 3) || !validText(v.session_type, 24, 1) || !TYPES.includes(v.session_type)) return null;
  if (!validText(v.starts_at, 64, 10) || !validText(v.ends_at, 64, 10) || !Number.isFinite(Date.parse(v.starts_at)) || !Number.isFinite(Date.parse(v.ends_at)) || Date.parse(v.ends_at) <= Date.parse(v.starts_at)) return null;
  if (!validText(v.timezone, 80, 1) || !validUrl(v.meeting_url) || !validUrl(v.recording_url) || !validUrl(v.slides_url)) return null;
  const optional = (key: string, max: number) => v[key] == null || v[key] === "" ? null : validText(v[key], max) ? v[key].trim() : undefined;
  const abstract = optional("abstract", 12000);
  const track = optional("track_name", 120);
  const speaker = optional("speaker_name", 180);
  const speakerTitle = optional("speaker_title", 180);
  const institution = optional("speaker_institution", 240);
  const moderator = optional("moderator_name", 180);
  const room = optional("room_name", 120);
  if ([abstract, track, speaker, speakerTitle, institution, moderator, room].some((x) => x === undefined)) return null;
  return {
    title: v.title.trim(), session_type: v.session_type, starts_at: new Date(v.starts_at).toISOString(),
    ends_at: new Date(v.ends_at).toISOString(), timezone: v.timezone.trim(), abstract,
    track_name: track, speaker_name: speaker, speaker_title: speakerTitle,
    speaker_institution: institution, moderator_name: moderator, room_name: room,
    meeting_url: v.meeting_url || null, recording_url: v.recording_url || null, slides_url: v.slides_url || null,
  };
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const eventId = parseId(req.nextUrl.searchParams.get("event_id"));
  if (!eventId) return NextResponse.json({ error: "A valid event_id is required." }, { status: 400 });
  try {
    const rows = await database()`
      SELECT id,event_id,title,abstract,session_type,track_name,starts_at,ends_at,timezone,
        speaker_name,speaker_title,speaker_institution,moderator_name,room_name,meeting_url,
        recording_url,slides_url,status,display_order,created_at,updated_at
      FROM pcell_event_sessions WHERE event_id=${eventId}
      ORDER BY starts_at ASC,display_order ASC,id ASC
    `;
    return NextResponse.json({ sessions: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL] Agenda manager load failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Agenda manager is unavailable." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  if (!validOrigin(req)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(req.headers.get("content-length") || "0") > 18000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  const eventId = parseId(req.nextUrl.searchParams.get("event_id"));
  if (!eventId) return NextResponse.json({ error: "A valid event_id is required." }, { status: 400 });
  try {
    const value = parseSession(await readLimitedJsonBody(req, 18000));
    if (!value) return NextResponse.json({ error: "Invalid session details. Use valid dates and HTTPS links." }, { status: 400 });
    const rows = await database()`
      INSERT INTO pcell_event_sessions
        (event_id,title,abstract,session_type,track_name,starts_at,ends_at,timezone,speaker_name,
         speaker_title,speaker_institution,moderator_name,room_name,meeting_url,recording_url,slides_url,status)
      VALUES
        (${eventId},${value.title},${value.abstract},${value.session_type},${value.track_name},
         ${value.starts_at},${value.ends_at},${value.timezone},${value.speaker_name},
         ${value.speaker_title},${value.speaker_institution},${value.moderator_name},${value.room_name},
         ${value.meeting_url},${value.recording_url},${value.slides_url},'draft')
      RETURNING id,title,status
    `;
    return NextResponse.json({ session: rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Agenda session create failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Could not create session." }, { status: 503 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  if (!validOrigin(req)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(req.headers.get("content-length") || "0") > 2000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  try {
    const body: unknown = await readLimitedJsonBody(req, 2000);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    const v = body as Record<string, unknown>;
    const id = parseId(String(v.id ?? ""));
    if (!id || typeof v.status !== "string" || !STATUSES.includes(v.status)) return NextResponse.json({ error: "Invalid session status." }, { status: 400 });
    const rows = await database()`
      UPDATE pcell_event_sessions SET status=${v.status},updated_at=now()
      WHERE id=${id} RETURNING id,title,status
    `;
    if (!rows.length) return NextResponse.json({ error: "Session not found." }, { status: 404 });
    return NextResponse.json({ session: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Agenda session status update failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Could not update session." }, { status: 503 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  if (!validOrigin(req)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(req.headers.get("content-length") || "0") > 1000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  try {
    const body: unknown = await readLimitedJsonBody(req, 1000);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    const id = parseId(String((body as Record<string, unknown>).id ?? ""));
    if (!id) return NextResponse.json({ error: "Invalid session id." }, { status: 400 });
    const rows = await database()`DELETE FROM pcell_event_sessions WHERE id=${id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Session not found." }, { status: 404 });
    return NextResponse.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Agenda session delete failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Could not delete session." }, { status: 503 });
  }
}
