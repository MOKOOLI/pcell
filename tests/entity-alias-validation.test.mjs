import test from "node:test";
import assert from "node:assert/strict";
import { parseEntityAliasReviewBody, readLimitedBody } from "../lib/entity-alias-validation.mjs";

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
