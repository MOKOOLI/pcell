import test from "node:test";
import assert from "node:assert/strict";
import { classifyStoredGrantAvailability, fundingProviderFailure } from "../lib/funding-provider-utils.mjs";

test("distinguishes a connected stored Grants.gov query", () => {
  assert.deepEqual(classifyStoredGrantAvailability({ available: true }), { status: "available", returned: 0 });
});

test("distinguishes missing database configuration from query failure", () => {
  assert.equal(classifyStoredGrantAvailability({ available: false, errorCode: "database_not_configured" }).status, "unavailable");
  const failed = classifyStoredGrantAvailability({
    available: false, errorCode: "database_quota_exceeded",
    message: "Database quota limit reached. Source telemetry is temporarily unavailable; indexed-data status is unknown.",
  });
  assert.equal(failed.status, "error");
  assert.equal(failed.errorCode, "database_quota_exceeded");
  assert.match(failed.message, /quota limit reached/);
});

test("uses a safe generic diagnostic for malformed provider results", () => {
  const result = classifyStoredGrantAvailability(null);
  assert.equal(result.status, "unavailable");
  assert.equal(result.returned, 0);
});


test("returns stable safe diagnostics for external funding provider failures", () => {
  for (const provider of ["nihReporter", "europePmcGrist"]) {
    const failure = fundingProviderFailure(provider);
    assert.equal(failure.status, "error");
    assert.equal(failure.errorCode, "provider_request_failed");
    assert.equal(failure.returned, 0);
    assert.match(failure.message, /Retry later/);
    assert.equal(failure.message.includes("ECONNRESET"), false);
  }
});
