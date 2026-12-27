import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

export const dynamic = "force-dynamic";
const allowedFormats = ["in_person", "online", "hybrid"] as const;
const allowedModalities = ["CAR-T", "TCR-T", "TIL", "NK", "MSC", "HSC/HSCT", "iPSC", "Gene therapy", "Gene editing", "Exosome/EV"];

function safeUrl(value: unknown, required = false): string | null {
  if (typeof value !== "string" || !value.trim()) return required ? null : null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString();
  } catch { return null; }
}

function parseLocalDateTime(value: unknown, timezone: string): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const [datePart,timePart] = value.split("T");
  const [year,month,day] = datePart.split("-").map(Number);
  const [hour,minute] = timePart.split(":").map(Number);
  const wallClock = Date.UTC(year,month-1,day,hour,minute);
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23" });
    const parts = Object.fromEntries(formatter.formatToParts(new Date(wallClock)).map((part) => [part.type,part.value]));
    const represented = Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),Number(parts.hour),Number(parts.minute),Number(parts.second));
    const offset = represented - wallClock;
    const result = new Date(wallClock - offset);
    const check = Object.fromEntries(formatter.formatToParts(result).map((part) => [part.type,part.value]));
    if (Number(check.year)!==year || Number(check.month)!==month || Number(check.day)!==day || Number(check.hour)!==hour || Number(check.minute)!==minute) return null;
    return result;
  } catch { return null; }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin || origin !== req.nextUrl.origin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });

  try {
    const body: unknown = await readLimitedJsonBody(req, 12000);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    const v = body as Record<string, unknown>;
    // Honeypot: silently accept automated submissions without storing them.
    if (typeof v.website === "string" && v.website.trim()) return NextResponse.json({ accepted: true }, { status: 202 });

    const title = typeof v.title === "string" ? v.title.trim().slice(0, 240) : "";
    const description = typeof v.description === "string" ? v.description.trim().slice(0, 5000) : "";
    const organizer = typeof v.organizer === "string" ? v.organizer.trim().slice(0, 200) : "";
    const email = typeof v.email === "string" ? v.email.trim().slice(0, 254) : "";
    const consent = v.consent === true;
    const timezone = typeof v.timezone === "string" ? v.timezone.trim().slice(0, 80) : "UTC";
    const startAt = parseLocalDateTime(v.startAt, timezone);
    const endAt = typeof v.endAt === "string" && v.endAt ? parseLocalDateTime(v.endAt, timezone) : null;
    const format = typeof v.format === "string" ? v.format : "";
    const eventUrl = safeUrl(v.eventUrl, true);
    const registrationUrl = v.registrationUrl ? safeUrl(v.registrationUrl) : null;
    let meetingUrl = v.meetingUrl ? safeUrl(v.meetingUrl) : null;
    const venue = typeof v.venue === "string" ? v.venue.trim().slice(0, 240) : "";
    const country = typeof v.country === "string" ? v.country.trim().slice(0, 120) : "";
    const modalities = Array.isArray(v.modalities) ? v.modalities.filter((x): x is string => typeof x === "string" && allowedModalities.includes(x)).slice(0, 8) : [];

    if (!consent) return NextResponse.json({ error: "Consent is required to process this submission." }, { status: 400 });
    if (!isCgtRelevantEvent({ title, description, modalities })) return NextResponse.json({ error: "Only events with explicit cell-therapy or gene-therapy relevance can be submitted to PCELL." }, { status: 400 });
    if (title.length < 8 || description.length < 30 || organizer.length < 2) return NextResponse.json({ error: "Please provide a title, organizer and a meaningful description." }, { status: 400 });
    if (!startAt || Number.isNaN(startAt.getTime()) || startAt.getTime() < Date.now() - 86400000 * 365) return NextResponse.json({ error: "Please provide a valid event date." }, { status: 400 });
    if (typeof v.endAt === "string" && v.endAt && !endAt) return NextResponse.json({ error: "Please provide a valid end time in the selected time zone." }, { status: 400 });
    if (endAt && (Number.isNaN(endAt.getTime()) || endAt <= startAt)) return NextResponse.json({ error: "End time must be after start time." }, { status: 400 });
    if (!allowedFormats.includes(format as typeof allowedFormats[number])) return NextResponse.json({ error: "Choose a valid event format." }, { status: 400 });
    // Provide a free Jitsi room for online/hybrid community events when no organizer link is supplied.
    if (!meetingUrl && (format === "online" || format === "hybrid")) meetingUrl = `https://meet.jit.si/PCELL-${randomUUID()}`;
    if (!eventUrl) return NextResponse.json({ error: "A secure official event page URL (https) is required." }, { status: 400 });
    if (v.registrationUrl && !registrationUrl) return NextResponse.json({ error: "Registration URL must use https." }, { status: 400 });
    if (v.meetingUrl && !meetingUrl) return NextResponse.json({ error: "Meeting URL must use https." }, { status: 400 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid contact email." }, { status: 400 });
    try { new Intl.DateTimeFormat("en", { timeZone: timezone }); } catch { return NextResponse.json({ error: "Invalid time zone." }, { status: 400 }); }

    if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Event submissions are temporarily unavailable." }, { status: 503 });
    const sql = neon(process.env.DATABASE_URL);
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const pepper = process.env.PCELL_RATE_LIMIT_SECRET || process.env.CRON_SECRET || process.env.DATABASE_URL;
    const ipHash = createHash("sha256").update(pepper + ":" + forwarded).digest("hex");
    const duplicate = await sql`SELECT id FROM pcell_events WHERE lower(event_url)=lower(${eventUrl}) AND status IN ('pending_review','published') LIMIT 1`;
    if (duplicate.length) return NextResponse.json({ error: "This event has already been submitted." }, { status: 409 });
    const recent = await sql`SELECT count(*)::int AS count FROM pcell_events WHERE submitter_ip_hash=${ipHash} AND created_at > now() - interval '24 hours'`;
    if (Number(recent[0]?.count || 0) >= 5) return NextResponse.json({ error: "Submission limit reached. Please try again tomorrow." }, { status: 429 });

    const rows = await sql`
      INSERT INTO pcell_events
        (title,description,organizer,organizer_email,start_at,end_at,timezone,event_format,venue,country,modalities,event_url,registration_url,meeting_url,submitted_by_email,submitter_ip_hash)
      VALUES
        (${title},${description},${organizer},${email || null},${startAt.toISOString()},${endAt ? endAt.toISOString() : null},${timezone},${format},${venue || null},${country || null},${modalities},${eventUrl},${registrationUrl},${meetingUrl},${email || null},${ipHash})
      RETURNING id
    `;
    return NextResponse.json({ accepted: true, id: rows[0].id, message: "Submitted for editorial review." }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
    if (error instanceof Error && "code" in error && error.code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    console.error("[PCELL] Event submission failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Event submission failed. Please try again later." }, { status: 503 });
  }
}
