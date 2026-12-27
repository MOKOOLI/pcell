import test from "node:test";
import assert from "node:assert/strict";
import { hashPublicSubmissionRequester } from "../lib/public-submission-rate-limit.mjs";

function request(headers = {}) {
  return { headers: new Headers(headers) };
}

test("requester hashes are stable for the same trusted IP and secret", () => {
  const first = hashPublicSubmissionRequester(request({ "x-real-ip": "203.0.113.8", "x-forwarded-for": "198.51.100.9, 10.0.0.1" }), "a-secret-that-is-at-least-32-characters");
  const second = hashPublicSubmissionRequester(request({ "x-real-ip": "203.0.113.8" }), "a-secret-that-is-at-least-32-characters");
  assert.equal(first, second);
  assert.match(first, /^[a-f0-9]{64}$/);
});

test("requester hashes differ across trusted IPs and secrets", () => {
  const secretA = "secret-a-that-is-at-least-32-characters";
  const a = hashPublicSubmissionRequester(request({ "x-real-ip": "203.0.113.8" }), secretA);
  const b = hashPublicSubmissionRequester(request({ "x-real-ip": "203.0.113.9" }), secretA);
  const c = hashPublicSubmissionRequester(request({ "x-real-ip": "203.0.113.8" }), "secret-b-that-is-at-least-32-characters");
  assert.notEqual(a, b);
  assert.notEqual(a, c);
});

test("missing trusted IP uses a stable shared fallback", () => {
  const secret = "secret-that-is-at-least-32-characters";
  const a = hashPublicSubmissionRequester(request(), secret);
  const b = hashPublicSubmissionRequester(request(), secret);
  assert.equal(a, b);
  assert.match(a, /^[a-f0-9]{64}$/);
});

test("missing or weak secret fails closed", () => {
  assert.throws(() => hashPublicSubmissionRequester(request(), undefined), /RATE_LIMIT_SECRET_MISSING/);
  assert.throws(() => hashPublicSubmissionRequester(request(), "short"), /RATE_LIMIT_SECRET_MISSING/);
});
