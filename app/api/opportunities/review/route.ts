import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { readLimitedRequestBody } from "@/lib/read-limited-request-body.mjs";

export const dynamic = "force-dynamic";

function authorization(req: NextRequest): "ok" | "unconfigured" | "invalid" {
  const expected = process.env.PCELL_OPPORTUNITY_REVIEW_TOKEN?.trim() || "";
  if (!expected) return "unconfigured";
  const header = req.headers.get("authorization") || "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!supplied) return "invalid";
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b) ? "ok" : "invalid";
}

function accessResponse(state: "unconfigured" | "invalid") {
  return state === "unconfigured"
    ? NextResponse.json({ error: "Editorial review is not configured. Set PCELL_OPPORTUNITY_REVIEW_TOKEN in the deployment environment." }, { status: 503 })
    : NextResponse.json({ error: "Editorial authorization required." }, { status: 401 });
}

function database() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}

export async function GET(req: NextRequest) {
  const auth = authorization(req);
  if (auth !== "ok") return accessResponse(auth);
  try {
    const rows = await database()`
      SELECT id,opportunity_type,title,title_fa,summary,summary_fa,modalities,organization,country,
        remote,project_stage,funding_amount::text,funding_currency,deadline,source_url,application_url,
        contact_email,source_key,external_id,source_attribution,submitter_name,submitter_email,created_at
      FROM pcell_opportunities
      WHERE status='pending_review'
      ORDER BY created_at ASC
      LIMIT 100
    `;
    return NextResponse.json({ opportunities: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Opportunity review queue is unavailable. Check the database migration." }, { status: 503 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = authorization(req);
  if (auth !== "ok") return accessResponse(auth);
  if (!req.headers.get("origin") || req.headers.get("origin") !== req.nextUrl.origin)
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    let rawBody: string;
    try {
      rawBody = await readLimitedRequestBody(req, 6000);
    } catch (error) {
      if (error instanceof Error && error.message === "REQUEST_TOO_LARGE") {
        return NextResponse.json({ error: "Review request is too large." }, { status: 413 });
      }
      throw error;
    }
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON review action." }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body))
      return NextResponse.json({ error: "Invalid review action." }, { status: 400 });
    const value = body as Record<string, unknown>;
    const id = Number(value.id);
    const status = value.status;
    const note = typeof value.note === "string" ? value.note.trim().slice(0, 2000) : null;
    if (!Number.isSafeInteger(id) || id < 1 || typeof status !== "string" || !["published", "rejected"].includes(status))
      return NextResponse.json({ error: "Choose a valid opportunity and review status." }, { status: 400 });
    const rows = await database()`
      UPDATE pcell_opportunities
      SET status=${status}, review_note=${note}, reviewed_by='authenticated-editor',
          reviewed_at=now(), verified_at=CASE WHEN ${status}='published' THEN now() ELSE NULL END,
          updated_at=now()
      WHERE id=${id} AND status='pending_review'
      RETURNING id,status,reviewed_at::text
    `;
    if (!rows.length) return NextResponse.json({ error: "Opportunity is no longer pending or does not exist." }, { status: 409 });
    return NextResponse.json({ opportunity: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not update the editorial decision." }, { status: 503 });
  }
}
