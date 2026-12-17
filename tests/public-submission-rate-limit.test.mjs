import test from "node:test";
import assert from "node:assert/strict";
import { hashPublicSubmissionRequester } from "../lib/public-submission-rate-limit.mjs";

function request(headers = {}) {
  return { headers: new Headers(headers) };
}

test("public submission requester hashes are stable for the same requester and secret", () => {
  const first = hashPublicSubmissionRequester(request({ "x-forwarded-for": "203.0.113.8, 10.0.0.1" }), "a-secret");
  const second = hashPublicSubmissionRequester(request({ "x-forwarded-for": "203.0.113.8" }), "a-secret");
  assert.equal(first, second);
  assert.match(first, /^[a-f0-9]{64}$/);
});

test("public submission requester hashes differ across IPs and secrets", () => {
  const a = hashPublicSubmissionRequester(request({ "x-real-ip": "203.0.113.8" }), "secret-a");
  const b = hashPublicSubmissionRequester(request({ "x-real-ip": "203.0.113.9" }), "secret-a");
  const c = hashPublicSubmissionRequester(request({ "x-real-ip": "203.0.113.8" }), "secret-b");
  assert.notEqual(a, b);
  assert.notEqual(a, c);
});

test("missing IP headers use a stable non-identifying fallback", () => {
  const a = hashPublicSubmissionRequester(request(), "secret");
  const b = hashPublicSubmissionRequester(request(), "secret");
  assert.equal(a, b);
  assert.match(a, /^[a-f0-9]{64}$/);
});
