import test from "node:test";
import assert from "node:assert/strict";
import { classifySourceHealthError, sanitizeSourceHealthError } from "../lib/source-health-errors.mjs";

test("classifies Neon HTTP 402 as quota exhaustion without claiming empty data", () => {
  const result = classifySourceHealthError({ status: 402, message: "Neon request failed" });
  assert.equal(result.code, "database_quota_exceeded");
  assert.equal(result.retryable, false);
  assert.match(result.message, /status is unknown/i);
});

test("recognizes quota wording when the provider wraps the status in the message", () => {
  const result = classifySourceHealthError(new Error("HTTP 402: data transfer quota exceeded"));
  assert.equal(result.code, "database_quota_exceeded");
});

test("marks rate limits as retryable", () => {
  const result = classifySourceHealthError({ statusCode: 429 });
  assert.equal(result.code, "database_rate_limited");
  assert.equal(result.retryable, true);
});

test("marks server failures as retryable", () => {
  const result = classifySourceHealthError({ cause: { status: 503 } });
  assert.equal(result.code, "database_service_unavailable");
  assert.equal(result.retryable, true);
});

test("does not expose raw database errors or credentials", () => {
  const result = classifySourceHealthError(new Error("password=super-secret"));
  assert.equal(result.code, "source_health_query_failed");
  assert.equal(result.message.includes("super-secret"), false);
});

test("removes query strings from upstream URLs but preserves useful endpoint context", () => {
  const result = sanitizeSourceHealthError(new Error("HTTP 503 from https://example.org/api/search?token=secret&query=private"));
  assert.match(result, /https:\/\/example\.org\/api\/search \[query omitted\]/);
  assert.doesNotMatch(result, /secret|private|token=/i);
});

test("redacts credential assignments and bounds public error length", () => {
  const result = sanitizeSourceHealthError(new Error("request failed api_key=supersecret " + "x".repeat(600)));
  assert.doesNotMatch(result, /supersecret/);
  assert.ok(result.length <= 320);
});
