import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { constantTimeTokenMatch, createApiKey } from "@/lib/api-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const expected = process.env.PCELL_API_ADMIN_TOKEN;
  const supplied = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  return Boolean(expected && supplied && constantTimeTokenMatch(supplied, expected));
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Admin authorization required." }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
    const plan = body.plan === "professional" ? "professional" : "developer";
    const dailyLimit = plan === "professional" ? 10000 : 1000;
    const allowedScopes = new Set(["companies", "clinical-trials", "patents", "funding", "events", "news", "therapies"]);
    const scopes = Array.isArray(body.scopes) ? body.scopes.filter((v: unknown): v is string => typeof v === "string" && allowedScopes.has(v)).slice(0, 7) : ["*"];
    if (!name) return NextResponse.json({ error: "A key name is required." }, { status: 400 });
    const { key, keyHash, keyPrefix } = createApiKey();
    const sql = neon(process.env.DATABASE_URL);
    await sql`
      INSERT INTO pcell_api_keys (key_hash, key_prefix, name, plan, daily_limit, scopes)
      VALUES (${keyHash}, ${keyPrefix}, ${name}, ${plan}, ${dailyLimit}, ${scopes.length ? scopes : ["*"]})
    `;
    return NextResponse.json({ key, key_prefix: keyPrefix, name, plan, daily_limit: dailyLimit, scopes: scopes.length ? scopes : ["*"], warning: "This secret is shown once. Store it securely; PCELL cannot reveal it again." }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL API] Key provisioning failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Could not provision API key. Apply the developer API migration and check the database." }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Admin authorization required." }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
  const prefix = (request.nextUrl.searchParams.get("prefix") || "").trim().slice(0, 20);
  if (!/^pcell_[A-Za-z0-9_-]{6,15}$/.test(prefix)) return NextResponse.json({ error: "Provide a valid key prefix." }, { status: 400 });
  try {
    const rows = await neon(process.env.DATABASE_URL)`
      UPDATE pcell_api_keys SET revoked_at=now()
      WHERE key_prefix=${prefix} AND revoked_at IS NULL
      RETURNING key_prefix
    `;
    return NextResponse.json({ revoked: rows.length > 0, key_prefix: prefix });
  } catch {
    return NextResponse.json({ error: "Could not revoke the API key." }, { status: 503 });
  }
}
