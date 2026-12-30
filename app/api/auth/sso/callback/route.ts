import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { signHs256, verifyHs256 } from "@/lib/auth/sso";

export const dynamic = "force-dynamic";

const trimTrailingSlash = (value: string) => value.endsWith("/") ? value.slice(0, -1) : value;
const APP_URL = trimTrailingSlash(process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir");
const API_URL = trimTrailingSlash(process.env.BIOAIFLOW_SSO_API_URL || "https://primer-ai.onrender.com");
const ISSUER = trimTrailingSlash(process.env.BIOAIFLOW_SSO_ISSUER || "https://primer-ai.onrender.com");

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function failure(status: string, lang: string = "fa") {
  const locale = lang === "en" ? "en" : "fa";
  const response = NextResponse.redirect(new URL(`/${locale}/auth?sso=${encodeURIComponent(status)}`, APP_URL));
  for (const name of ["pcell_sso_state", "pcell_sso_verifier", "pcell_sso_nonce", "pcell_sso_lang"]) {
    response.cookies.set(name, "", { path: "/api/auth/sso/callback", maxAge: 0 });
  }
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") || "";
  const state = request.nextUrl.searchParams.get("state") || "";
  const expectedState = request.cookies.get("pcell_sso_state")?.value || "";
  const verifier = request.cookies.get("pcell_sso_verifier")?.value || "";
  const nonce = request.cookies.get("pcell_sso_nonce")?.value || "";
  const lang = request.cookies.get("pcell_sso_lang")?.value === "en" ? "en" : "fa";
  if (!code || !state || !expectedState || !safeEqual(state, expectedState) || !verifier || !nonce) {
    return failure("state_error", lang);
  }

  const clientId = process.env.BIOAIFLOW_SSO_CLIENT_ID || "";
  const clientSecret = process.env.BIOAIFLOW_SSO_CLIENT_SECRET || "";
  const tokenSecret = process.env.BIOAIFLOW_SSO_TOKEN_SECRET || "";
  const cookieSecret = process.env.PCELL_SSO_COOKIE_SECRET || "";
  const redirectUri = `${APP_URL}/api/auth/sso/callback`;
  if (!clientId || !clientSecret || tokenSecret.length < 32 || cookieSecret.length < 32) {
    return failure("not_configured", lang);
  }

  try {
    const tokenResponse = await fetch(`${API_URL}/identity/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId, client_secret: clientSecret,
        redirect_uri: redirectUri, code, code_verifier: verifier,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const tokenData = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || typeof tokenData.id_token !== "string") return failure("token_exchange_failed", lang);

    const claims = verifyHs256(tokenData.id_token, tokenSecret);
    const now = Math.floor(Date.now() / 1000);
    if (!claims || claims.iss !== ISSUER || claims.aud !== clientId ||
        claims.nonce !== nonce || typeof claims.sub !== "string" || !claims.sub ||
        typeof claims.email !== "string" || claims.email_verified !== true ||
        typeof claims.exp !== "number" || claims.exp <= now) {
      return failure("invalid_identity_token", lang);
    }

    const localSession = signHs256({
      iss: ISSUER, aud: clientId, sub: claims.sub,
      email: claims.email, emailVerified: true,
      name: typeof claims.name === "string" ? claims.name : claims.email,
      iat: now, exp: now + 8 * 60 * 60,
    }, cookieSecret);
    const response = NextResponse.redirect(new URL(`/${lang}/connect?sso=success`, APP_URL));
    response.cookies.set("pcell_sso_session", localSession, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/", maxAge: 8 * 60 * 60,
    });
    for (const name of ["pcell_sso_state", "pcell_sso_verifier", "pcell_sso_nonce", "pcell_sso_lang"]) {
      response.cookies.set(name, "", { path: "/api/auth/sso/callback", maxAge: 0 });
    }
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch {
    return failure("identity_unavailable", lang);
  }
}
