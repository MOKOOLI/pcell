import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";

export const dynamic = "force-dynamic";

const trimTrailingSlash = (value: string) => value.endsWith("/") ? value.slice(0, -1) : value;
const APP_URL = trimTrailingSlash(process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir");
const BIOAIFLOW_SITE_URL = trimTrailingSlash(process.env.BIOAIFLOW_SSO_SITE_URL || "https://www.bioaiflow.ir");

export async function GET(request: Request) {
  const langValue = new URL(request.url).searchParams.get("lang");
  const lang = langValue === "en" ? "en" : "fa";
  const clientId = process.env.BIOAIFLOW_SSO_CLIENT_ID || "";
  if (!clientId || !process.env.BIOAIFLOW_SSO_CLIENT_SECRET ||
      !(process.env.BIOAIFLOW_SSO_TOKEN_SECRET || "").trim() ||
      (process.env.PCELL_SSO_COOKIE_SECRET || "").length < 32) {
    return NextResponse.redirect(new URL(`/${lang}/auth?sso=not_configured`, APP_URL));
  }

  const callback = `${APP_URL}/api/auth/sso/callback`;
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const nonce = randomBytes(32).toString("base64url");
  const authorizationRequest = {
    client_id: clientId,
    redirect_uri: callback,
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  };
  const encoded = Buffer.from(JSON.stringify(authorizationRequest)).toString("base64url");
  const target = new URL("/fa/login", BIOAIFLOW_SITE_URL);
  target.searchParams.set("sso_request", encoded);
  const response = NextResponse.redirect(target, 302);
  const cookieOptions = {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const, path: "/api/auth/sso/callback", maxAge: 600,
  };
  response.cookies.set("pcell_sso_state", state, cookieOptions);
  response.cookies.set("pcell_sso_verifier", verifier, cookieOptions);
  response.cookies.set("pcell_sso_nonce", nonce, cookieOptions);
  response.cookies.set("pcell_sso_lang", lang, cookieOptions);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
