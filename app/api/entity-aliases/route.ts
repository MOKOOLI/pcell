import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { canReviewEntityAliases } from "@/lib/editorial-auth.mjs";

export const dynamic = "force-dynamic";
function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}
function trustedActor(req: NextRequest) {
  const actor = req.headers.get("x-pcell-editorial-actor");
  const role = req.headers.get("x-pcell-editorial-role");
  return actor && (role === "editor" || role === "admin") ? { actor, role } : null;
}
async function readLimitedBody(req: NextRequest, maxBytes = 4000): Promise<string> {
  const reader = req.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("REQUEST_TOO_LARGE");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}
export async function GET(req: NextRequest) {
  const account = trustedActor(req);
  if (!account) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  try {
    const rows = await db()`
      SELECT id, left_entity_key, right_entity_key, left_name, right_name,
        match_key, matching_rule, review_status, created_at
      FROM entity_alias_candidates
      WHERE review_status='pending_review'
      ORDER BY created_at DESC, id DESC
      LIMIT 200
    `;
    return NextResponse.json(
      { items: rows, can_review: canReviewEntityAliases(account.role) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[PCELL] Entity alias queue load failed", error);
    return NextResponse.json({ error: "Entity review queue unavailable" }, { status: 503 });
  }
}
export async function PATCH(req: NextRequest) {
  const account = trustedActor(req);
  if (!account) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!canReviewEntityAliases(account.role)) return NextResponse.json({ error: "Administrator review required" }, { status: 403 });
  if (req.headers.get("origin") !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    let rawBody: string;
    try {
      rawBody = await readLimitedBody(req);
    } catch (error) {
      if (error instanceof Error && error.message === "REQUEST_TOO_LARGE") {
        return NextResponse.json({ error: "Request too large" }, { status: 413 });
      }
      throw error;
    }
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid review action" }, { status: 400 });
    }
    const value = body as Record<string, unknown>;
    const id = Number(value.id);
    const decision = value.decision;
    const note = typeof value.note === "string" ? value.note.trim().slice(0, 1500) : null;
    if (!Number.isSafeInteger(id) || id < 1 || (decision !== "accepted" && decision !== "rejected")) {
      return NextResponse.json({ error: "Invalid review action" }, { status: 400 });
    }
    const rows = await db()`
      UPDATE entity_alias_candidates
      SET review_status=${decision}, reviewed_by=${account.actor},
          review_note=${note}, reviewed_at=now(), updated_at=now()
      WHERE id=${id} AND review_status='pending_review'
      RETURNING id, review_status, reviewed_by, reviewed_at
    `;
    if (!rows.length) return NextResponse.json({ error: "Candidate is no longer pending or does not exist" }, { status: 409 });
    // Acceptance records a reviewed decision only. It deliberately does not merge entity keys.
    return NextResponse.json({ item: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL] Entity alias review failed", error);
    return NextResponse.json({ error: "Could not save entity review" }, { status: 503 });
  }
}
