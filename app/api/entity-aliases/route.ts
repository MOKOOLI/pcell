import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getEntityAliasPatchAccess, getTrustedEntityAliasActor, parseEntityAliasReviewBody, readLimitedBody } from "@/lib/entity-alias-validation.mjs";
import { canReviewEntityAliases } from "@/lib/editorial-auth.mjs";

export const dynamic = "force-dynamic";
function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}
function trustedActor(req: NextRequest) {
  return getTrustedEntityAliasActor(
    req.headers.get("x-pcell-editorial-actor"),
    req.headers.get("x-pcell-editorial-role")
  );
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
  const access = getEntityAliasPatchAccess(
    req.headers.get("x-pcell-editorial-actor"),
    req.headers.get("x-pcell-editorial-role"),
    req.headers.get("origin"),
    req.nextUrl.origin
  );
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });
  const account = access.account;
  // Keep the runtime guard as well as the pure access check so TypeScript and
  // future helper refactors cannot leave the reviewer identity undefined.
  if (!account) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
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

    const parsed = parseEntityAliasReviewBody(rawBody) as
      | { ok: true; value: { id: number; decision: "accepted" | "rejected"; note: string | null } }
      | { ok: false; error: "invalid_json" | "invalid_action" };
    if (!parsed.ok) {
      return NextResponse.json(
        { error: parsed.error === "invalid_json" ? "Invalid JSON body" : "Invalid review action" },
        { status: 400 }
      );
    }
    const { id, decision, note } = parsed.value;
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
