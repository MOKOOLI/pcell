import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { timingSafeEqual } from "node:crypto";
import { getMemberSession } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

const ORCID_BASE = (process.env.ORCID_AUTH_BASE_URL || "https://orcid.org").replace(/\/$/, "");
const APP_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir").replace(/\/$/, "");

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function returnToConnect(status: string) {
  const url = new URL("/fa/connect", APP_URL);
  url.searchParams.set("orcid", status);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state") || "";
  const cookieState = request.cookies.get("pcell_orcid_oauth_state")?.value || "";
  const code = request.nextUrl.searchParams.get("code") || "";
  const providerError = request.nextUrl.searchParams.get("error");
  const response = (status: string) => {
    const result = returnToConnect(status);
    result.cookies.delete("pcell_orcid_oauth_state");
    result.headers.set("Cache-Control", "no-store");
    result.headers.set("Referrer-Policy", "no-referrer");
    return result;
  };
  if (!state || !cookieState || !safeEqual(state, cookieState)) return response("state_error");
  if (providerError || !code) return response("cancelled");

  const session = await getMemberSession();
  const user = session?.user as ({ id?: string; email?: string; emailVerified?: boolean } | undefined);
  if (!user?.id || !user.email || user.emailVerified !== true) return response("session_expired");

  const clientId = process.env.ORCID_CLIENT_ID;
  const clientSecret = process.env.ORCID_CLIENT_SECRET;
  const redirectUri = process.env.ORCID_REDIRECT_URI;
  const databaseUrl = process.env.DATABASE_URL;
  if (!clientId || !clientSecret || !redirectUri || !databaseUrl) return response("not_configured");

  try {
    const tokenResponse = await fetch(new URL("/oauth/token", ORCID_BASE), {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId, client_secret: clientSecret,
        grant_type: "authorization_code", code, redirect_uri: redirectUri,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!tokenResponse.ok) return response("exchange_failed");
    const token = await tokenResponse.json() as { orcid?: string; name?: string };
    const orcid = (token.orcid || "").toUpperCase();
    if (!/^\d{4}-\d{4}-\d{4}-[0-9]{3}[0-9X]$/.test(orcid)) return response("invalid_identity");

    const sql = neon(databaseUrl);
    const existing = await sql`SELECT user_id FROM pcell_member_orcid_identities WHERE orcid_id=${orcid} LIMIT 1`;
    if (existing.length && existing[0].user_id !== user.id) return response("already_linked");

    await sql`INSERT INTO pcell_member_orcid_identities (user_id, orcid_id, orcid_name)
      VALUES (${user.id}, ${orcid}, ${(token.name || "").slice(0, 160) || null})
      ON CONFLICT (user_id) DO UPDATE SET orcid_id=EXCLUDED.orcid_id,
        orcid_name=EXCLUDED.orcid_name, linked_at=now()`;
    return response("linked");
  } catch (error) {
    console.error("[PCELL] ORCID linking failed", error instanceof Error ? error.name : "UnknownError");
    return response("unavailable");
  }
}
