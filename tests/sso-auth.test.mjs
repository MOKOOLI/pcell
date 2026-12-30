import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const start = read("../app/api/auth/sso/start/route.ts");
const callback = read("../app/api/auth/sso/callback/route.ts");
const server = read("../lib/auth/server.ts");
const tokens = read("../lib/auth/sso.ts");
const logout = read("../app/api/auth/sso/logout/route.ts");

test("SSO start uses state, nonce, PKCE S256, and HttpOnly short-lived cookies", () => {
  assert.match(start, /randomBytes\(32\)/);
  assert.match(start, /createHash\("sha256"\)/);
  assert.match(start, /code_challenge_method: "S256"/);
  assert.match(start, /httpOnly: true/);
  assert.match(start, /maxAge: 600/);
});

test("callback validates state, issuer, audience, nonce, expiry, and verified email", () => {
  assert.match(callback, /safeEqual\(state, expectedState\)/);
  assert.match(callback, /claims\.iss !== ISSUER/);
  assert.match(callback, /claims\.aud !== clientId/);
  assert.match(callback, /claims\.nonce !== nonce/);
  assert.match(callback, /claims\.email_verified !== true/);
  assert.match(callback, /claims\.exp <= now/);
});

test("server session falls back to central identity without requiring Neon Auth", () => {
  assert.match(server, /const sharedSession = await getBioAIFlowSession\(\)/);
  assert.match(server, /pcell_sso_session/);
  assert.match(server, /claims\.emailVerified !== true/);
});

test("HS256 utility rejects non-HS256 headers and uses constant-time signature comparison", () => {
  assert.match(tokens, /header\.alg !== "HS256"/);
  assert.match(tokens, /timingSafeEqual/);
});

test("sign-out clears the first-party SSO session cookie", () => {
  assert.match(logout, /pcell_sso_session/);
  assert.match(logout, /maxAge: 0/);
});
