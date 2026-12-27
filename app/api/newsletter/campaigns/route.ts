import { NextRequest, NextResponse } from "next/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { neon } from "@neondatabase/serverless";
import { canApproveCampaign } from "@/lib/editorial-auth.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const ALLOWED_INTERESTS = new Set(["CAR-T", "TCR-T", "TIL", "NK", "MSC", "iPSC", "HSC", "Treg", "Manufacturing", "Clinical trials", "Regulatory"]);

function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}
function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  return Boolean(origin && origin === req.nextUrl.origin);
}
function parseDraft(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const value = body as Record<string, unknown>;
  const internalTitle = typeof value.internalTitle === "string" ? value.internalTitle.trim() : "";
  const language = value.language;
  const subject = typeof value.subject === "string" ? value.subject.trim() : "";
  const preheader = typeof value.preheader === "string" ? value.preheader.trim() : "";
  const bodyText = typeof value.bodyText === "string" ? value.bodyText.trim() : "";
  const rawInterests = value.audienceInterests;
  if (!Array.isArray(rawInterests) || rawInterests.some((item) => typeof item !== "string" || !ALLOWED_INTERESTS.has(item))) return null;
  const interests = [...new Set(rawInterests as string[])];
  if (internalTitle.length < 3 || internalTitle.length > 120) return null;
  if (language !== "fa" && language !== "en") return null;
  if (subject.length < 3 || subject.length > 150 || preheader.length > 180) return null;
  if (bodyText.length < 20 || bodyText.length > 12000) return null;
  return { internalTitle, language, subject, preheader, bodyText, interests };
}

export async function GET(req: NextRequest) {
  try {
    const sql = db();
    const campaigns = await sql`
      SELECT c.id, c.internal_title, c.language, c.subject, c.preheader,
        c.body_text, c.audience_interests, c.status, c.created_at,
        c.updated_at, c.approved_at,
        (
          SELECT COUNT(*)::int FROM newsletter_subscribers s
          WHERE s.status='active'
            AND (cardinality(c.audience_interests)=0 OR s.interests && c.audience_interests)
        ) AS audience_size
      FROM newsletter_campaigns c
      ORDER BY c.updated_at DESC
      LIMIT 50
    `;
    return NextResponse.json({ campaigns }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL] Newsletter campaign list failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Campaign workspace is unavailable." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const actor = req.headers.get("x-pcell-editorial-actor") || "editor";
  if (!sameOrigin(req)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(req.headers.get("content-length") || "0") > 20000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  let body: unknown;
  try { body = await readLimitedJsonBody(req, 20000); } catch (error) { const code = error instanceof Error && "code" in error ? error.code : null; return NextResponse.json({ error: code === "REQUEST_TOO_LARGE" ? "Request too large." : "Invalid JSON." }, { status: code === "REQUEST_TOO_LARGE" ? 413 : 400 }); }
  const draft = parseDraft(body);
  if (!draft) return NextResponse.json({ error: "Please check the draft fields and selected interests." }, { status: 400 });
  try {
    const sql = db();
    const rows = await sql`
      WITH created AS (
        INSERT INTO newsletter_campaigns (
          internal_title, language, subject, preheader, body_text, audience_interests, status
        ) VALUES (
          ${draft.internalTitle}, ${draft.language}, ${draft.subject}, ${draft.preheader},
          ${draft.bodyText}, ${draft.interests}, 'draft'
        )
        RETURNING id, status, language, audience_interests
      ), logged AS (
        INSERT INTO newsletter_campaign_events (campaign_id, event_type, actor, metadata)
        SELECT id, 'created', ${actor},
          jsonb_build_object('language', language, 'audience_interest_count', cardinality(audience_interests))
        FROM created
        RETURNING campaign_id
      )
      SELECT created.id, created.status FROM created
      JOIN logged ON logged.campaign_id = created.id
    `;
    return NextResponse.json({ campaign: rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL] Newsletter campaign draft creation failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Draft could not be saved." }, { status: 503 });
  }
}

export async function PATCH(req: NextRequest) {
  const actor = req.headers.get("x-pcell-editorial-actor") || "editor";
  const role = req.headers.get("x-pcell-editorial-role") || "editor";
  if (!sameOrigin(req)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(req.headers.get("content-length") || "0") > 20000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  let body: unknown;
  try { body = await readLimitedJsonBody(req, 20000); } catch (error) { const code = error instanceof Error && "code" in error ? error.code : null; return NextResponse.json({ error: code === "REQUEST_TOO_LARGE" ? "Request too large." : "Invalid JSON." }, { status: code === "REQUEST_TOO_LARGE" ? 413 : 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const value = body as Record<string, unknown>;
  const id = Number(value.id);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "Invalid campaign ID." }, { status: 400 });
  try {
    const sql = db();
    if (value.action === "approve") {
      if (!canApproveCampaign(role)) return NextResponse.json({ error: "Administrator approval is required." }, { status: 403 });
      const rows = await sql`
        WITH approved AS (
          UPDATE newsletter_campaigns
          SET status='approved', approved_by=${actor}, approved_at=now(), updated_at=now()
          WHERE id=${id} AND status='draft'
          RETURNING id, status, approved_at
        ), logged AS (
          INSERT INTO newsletter_campaign_events (campaign_id, event_type, actor, metadata)
          SELECT id, 'approved', ${actor}, jsonb_build_object('approved_at', approved_at)
          FROM approved
          RETURNING campaign_id
        )
        SELECT approved.id, approved.status, approved.approved_at FROM approved
        JOIN logged ON logged.campaign_id = approved.id
      `;
      if (!rows.length) return NextResponse.json({ error: "Only a draft can be approved." }, { status: 409 });
      return NextResponse.json({ campaign: rows[0] }, { headers: { "Cache-Control": "no-store" } });
    }
    const draft = parseDraft(value);
    if (!draft) return NextResponse.json({ error: "Please check the draft fields and selected interests." }, { status: 400 });
    const rows = await sql`
      WITH updated AS (
        UPDATE newsletter_campaigns
        SET internal_title=${draft.internalTitle}, language=${draft.language},
            subject=${draft.subject}, preheader=${draft.preheader},
            body_text=${draft.bodyText}, audience_interests=${draft.interests},
            updated_at=now()
        WHERE id=${id} AND status='draft'
        RETURNING id, status, language, audience_interests
      ), logged AS (
        INSERT INTO newsletter_campaign_events (campaign_id, event_type, actor, metadata)
        SELECT id, 'updated', ${actor},
          jsonb_build_object('language', language, 'audience_interest_count', cardinality(audience_interests))
        FROM updated
        RETURNING campaign_id
      )
      SELECT updated.id, updated.status FROM updated
      JOIN logged ON logged.campaign_id = updated.id
    `;
    if (!rows.length) return NextResponse.json({ error: "Only an existing draft can be edited." }, { status: 409 });
    return NextResponse.json({ campaign: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL] Newsletter campaign update failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Campaign update failed." }, { status: 503 });
  }
}
