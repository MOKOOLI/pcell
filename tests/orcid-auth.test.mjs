import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("ORCID linking uses server-side authorization code exchange and minimum authenticate scope", async () => {
  const start = await readFile(new URL("../app/api/auth/orcid/route.ts", import.meta.url), "utf8");
  const callback = await readFile(new URL("../app/api/auth/orcid/callback/route.ts", import.meta.url), "utf8");
  assert.match(start, /getMemberSession/);
  assert.match(start, /emailVerified !== true/);
  assert.match(start, /randomBytes\(32\)/);
  assert.match(start, /scope", "\/authenticate"/);
  assert.match(start, /httpOnly: true/);
  assert.match(callback, /timingSafeEqual/);
  assert.match(callback, /grant_type: "authorization_code"/);
  assert.match(callback, /client_secret: clientSecret/);
  assert.match(callback, /ON CONFLICT \(user_id\)/);
  assert.match(callback, /already_linked/);
  assert.doesNotMatch(callback, /localStorage|sessionStorage/);
});

test("ORCID schema stores verified identifiers but no provider access tokens", async () => {
  const sql = await readFile(new URL("../db/migrations/20261230_01_pcell_member_orcid_identity.sql", import.meta.url), "utf8");
  assert.match(sql, /orcid_id TEXT NOT NULL UNIQUE/);
  assert.match(sql, /user_id TEXT PRIMARY KEY/);
  assert.match(sql, /pcell_member_orcid_format/);
  assert.doesNotMatch(sql, /access_token|client_secret/i);
});
