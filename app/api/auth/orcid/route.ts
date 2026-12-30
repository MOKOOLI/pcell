import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { getMemberSession } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

const ORCID_BASE = (process.env.ORCID_AUTH_BASE_URL || "https://orcid.org").replace(/\/$/, "");

export async function GET(request: Request) {
  const session = await getMemberSession();
  const user = session?.user as ({ id?: string; email?: string; emailVerified?: boolean } | undefined);
  if (!user?.id || !user.email || user.emailVerified !== true) {
    return NextResponse.json({ error: "Sign in with a verified PCELL account before linking ORCID." }, { status: 401 });
  }
  const clientId = process.env.ORCID_CLIENT_ID;
  const redirectUri = process.env.ORCID_REDIRECT_URI;
  if (!clientId || !redirectUri) {
    return NextResponse.json({ error: "ORCID linking is not configured for this deployment." }, { status: 503 });
  }
  const state = randomBytes(32).toString("base64url");
  const target = new URL("/oauth/authorize", ORCID_BASE);
  target.searchParams.set("client_id", clientId);
  target.searchParams.set("response_type", "code");
  target.searchParams.set("scope", "/authenticate");
  target.searchParams.set("redirect_uri", redirectUri);
  target.searchParams.set("state", state);
  const response = NextResponse.redirect(target);
  response.cookies.set("pcell_orcid_oauth_state", state, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/api/auth/orcid/callback", maxAge: 600,
  });
  return response;
}
