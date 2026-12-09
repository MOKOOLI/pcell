import test from "node:test";
import assert from "node:assert/strict";
import {
  canApproveCampaign,
  canReviewEntityAliases,
  createTrustedEditorialHeaders,
  resolveEditorialAccount
} from "../lib/editorial-auth.mjs";

const accounts = JSON.stringify([
  { username: "writer", password: "writer-password-123456", role: "editor" },
  { username: "owner", password: "owner-password-123456", role: "admin" }
]);
const basic = (value) => `Basic ${Buffer.from(value).toString("base64")}`;

test("valid editor credentials resolve only to editor role", () => {
  const result = resolveEditorialAccount(accounts, undefined, undefined, basic("writer:writer-password-123456"));
  assert.equal(result.kind, "authenticated");
  assert.equal(result.account.role, "editor");
});

test("valid administrator credentials resolve to admin role", () => {
  const result = resolveEditorialAccount(accounts, undefined, undefined, basic("owner:owner-password-123456"));
  assert.equal(result.kind, "authenticated");
  assert.equal(result.account.role, "admin");
});

test("invalid credentials and malformed configuration fail closed", () => {
  assert.equal(resolveEditorialAccount(accounts, undefined, undefined, basic("writer:wrong-password")).kind, "unauthorized");
  assert.equal(resolveEditorialAccount("{bad json", undefined, undefined, "").kind, "invalid_config");
  assert.equal(resolveEditorialAccount(undefined, undefined, undefined, "").kind, "unconfigured");
});

test("client-supplied identity headers are overwritten by authenticated identity", () => {
  const forged = new Headers({
    "x-pcell-editorial-actor": "attacker",
    "x-pcell-editorial-role": "admin"
  });
  const result = resolveEditorialAccount(accounts, undefined, undefined, basic("writer:writer-password-123456"));
  assert.equal(result.kind, "authenticated");
  const trusted = createTrustedEditorialHeaders(forged, result.account);
  assert.equal(trusted.get("x-pcell-editorial-actor"), "writer");
  assert.equal(trusted.get("x-pcell-editorial-role"), "editor");
});

test("untrusted identity headers are removed when no account is authenticated", () => {
  const forged = new Headers({
    "x-pcell-editorial-actor": "attacker",
    "x-pcell-editorial-role": "admin"
  });
  const trusted = createTrustedEditorialHeaders(forged, null);
  assert.equal(trusted.has("x-pcell-editorial-actor"), false);
  assert.equal(trusted.has("x-pcell-editorial-role"), false);
});

test("only admins may approve newsletter campaigns", () => {
  assert.equal(canApproveCampaign("admin"), true);
  assert.equal(canApproveCampaign("editor"), false);
  assert.equal(canApproveCampaign(null), false);
  assert.equal(canApproveCampaign("admin,editor"), false);
});

test("only admins may decide organization identity candidates", () => {
  assert.equal(canReviewEntityAliases("admin"), true);
  assert.equal(canReviewEntityAliases("editor"), false);
  assert.equal(canReviewEntityAliases(null), false);
  assert.equal(canReviewEntityAliases("admin,editor"), false);
});
