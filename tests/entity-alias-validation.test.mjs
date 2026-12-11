import test from "node:test";
import assert from "node:assert/strict";
import {
  getEntityAliasPatchAccess, getTrustedEntityAliasActor,
  parseEntityAliasReviewBody, readLimitedBody
} from "../lib/entity-alias-validation.mjs";

test("recognizes only trusted editorial roles and non-empty actors", () => {
  assert.deepEqual(getTrustedEntityAliasActor("reviewer@example.test", "editor"), {
    actor: "reviewer@example.test", role: "editor"
  });
  assert.deepEqual(getTrustedEntityAliasActor("admin@example.test", "admin"), {
    actor: "admin@example.test", role: "admin"
  });
  for (const [actor, role] of [
    [null, "admin"], ["", "admin"], ["   ", "admin"],
    ["user@example.test", "viewer"], ["user@example.test", null]
  ]) assert.equal(getTrustedEntityAliasActor(actor, role), null);
});

test("PATCH access denies unauthenticated requests before origin checks", () => {
  assert.deepEqual(getEntityAliasPatchAccess(null, null, null, "https://app.test"), {
    allowed: false, status: 401, error: "Authentication required"
  });
});

test("PATCH access denies editors even with a matching origin", () => {
  const result = getEntityAliasPatchAccess("editor@example.test", "editor", "https://app.test", "https://app.test");
  assert.equal(result.allowed, false);
  assert.equal(result.status, 403);
  assert.equal(result.error, "Administrator review required");
});

test("PATCH access denies missing, malformed and cross-origin origins", () => {
  for (const origin of [null, "", "not a URL", "https://attacker.test"]) {
    const result = getEntityAliasPatchAccess("admin@example.test", "admin", origin, "https://app.test");
    assert.equal(result.allowed, false);
    assert.equal(result.status, 403);
    assert.equal(result.error, "Invalid request origin");
  }
});

test("PATCH access allows an admin only with an exact same-origin match", () => {
  assert.deepEqual(
    getEntityAliasPatchAccess("admin@example.test", "admin", "https://app.test", "https://app.test"),
    { allowed: true, account: { actor: "admin@example.test", role: "admin" } }
  );
});

test("reads a body at exactly the byte limit", async () => {
  const raw = "a".repeat(4000);
  const request = new Request("https://example.test/api/entity-aliases", { method: "PATCH", body: raw });
  assert.equal(await readLimitedBody(request), raw);
});

test("counts UTF-8 bytes rather than JavaScript characters", async () => {
  const raw = "ا".repeat(2000);
  assert.equal(new TextEncoder().encode(raw).byteLength, 4000);
  const request = new Request("https://example.test/api/entity-aliases", { method: "PATCH", body: raw });
  assert.equal(await readLimitedBody(request), raw);
  const oversized = new Request("https://example.test/api/entity-aliases", { method: "PATCH", body: "ا".repeat(2001) });
  await assert.rejects(readLimitedBody(oversized), error => error.code === "REQUEST_TOO_LARGE");
});

test("rejects a streamed body as soon as it exceeds the byte limit", async () => {
  let canceled = false;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(2500));
      controller.enqueue(new Uint8Array(1501));
      controller.enqueue(new Uint8Array(100));
    },
    cancel() { canceled = true; }
  });
  const request = new Request("https://example.test/api/entity-aliases", { method: "PATCH", body: stream, duplex: "half" });
  await assert.rejects(readLimitedBody(request), error => error.code === "REQUEST_TOO_LARGE");
  assert.equal(canceled, true);
});

test("returns a distinct invalid-json result", () => {
  assert.deepEqual(parseEntityAliasReviewBody("{broken"), { ok: false, error: "invalid_json" });
});

test("rejects arrays, null and invalid review actions", () => {
  for (const raw of [
    "null", "[]", "{}", '{"id":0,"decision":"accepted"}',
    '{"id":1,"decision":"merge"}', '{"id":"42","decision":"accepted"}',
    '{"id":true,"decision":"accepted"}'
  ]) assert.deepEqual(parseEntityAliasReviewBody(raw), { ok: false, error: "invalid_action" });
});

test("accepts valid decisions and bounds reviewer notes", () => {
  const parsed = parseEntityAliasReviewBody(JSON.stringify({
    id: 42, decision: "accepted", note: "  " + "x".repeat(1600) + "  "
  }));
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.value, { id: 42, decision: "accepted", note: "x".repeat(1500) });
});
