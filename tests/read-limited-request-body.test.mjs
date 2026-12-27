import test from "node:test";
import assert from "node:assert/strict";
import { readLimitedRequestBody, readLimitedJsonBody } from "../lib/read-limited-request-body.mjs";

test("accepts a body exactly at the byte limit", async () => {
  const body = "a".repeat(6000);
  const request = new Request("https://example.test/review", { method: "PATCH", body });
  assert.equal(await readLimitedRequestBody(request, 6000), body);
});

test("enforces UTF-8 bytes rather than character count", async () => {
  const body = "ا".repeat(3000);
  const request = new Request("https://example.test/review", { method: "PATCH", body });
  assert.equal(new TextEncoder().encode(body).byteLength, 6000);
  assert.equal(await readLimitedRequestBody(request, 6000), body);
  const oversized = new Request("https://example.test/review", {
    method: "PATCH", body: "ا".repeat(3001)
  });
  await assert.rejects(readLimitedRequestBody(oversized, 6000), error => error.code === "REQUEST_TOO_LARGE");
});

test("rejects oversized streamed bodies even without Content-Length", async () => {
  let canceled = false;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(4000));
      controller.enqueue(new Uint8Array(2001));
    },
    cancel() { canceled = true; }
  });
  const request = new Request("https://example.test/review", {
    method: "PATCH", body: stream, duplex: "half"
  });
  await assert.rejects(readLimitedRequestBody(request, 6000), error => error.code === "REQUEST_TOO_LARGE");
  assert.equal(canceled, true);
});

test("rejects invalid limits", async () => {
  const request = new Request("https://example.test/review");
  await assert.rejects(readLimitedRequestBody(request, -1), TypeError);
});

test("parses JSON after enforcing streamed byte limits", async () => {
  const request = new Request("https://example.test/submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: "PCELL", ok: true }),
  });
  assert.deepEqual(await readLimitedJsonBody(request, 100), { title: "PCELL", ok: true });
});
test("distinguishes malformed JSON and oversized JSON", async () => {
  const malformed = new Request("https://example.test/submit", { method: "POST", body: "{" });
  await assert.rejects(readLimitedJsonBody(malformed, 20), error => error.code === "INVALID_JSON");
  const oversized = new Request("https://example.test/submit", { method: "POST", body: JSON.stringify({ text: "x".repeat(100) }) });
  await assert.rejects(readLimitedJsonBody(oversized, 20), error => error.code === "REQUEST_TOO_LARGE");
});
