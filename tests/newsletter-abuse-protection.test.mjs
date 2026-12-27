import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("newsletter throttling is requester-scoped and cannot be exhausted by one global bucket", () => {
  const source = readFileSync(new URL("../app/api/newsletter/subscribe/route.ts", import.meta.url), "utf8");
  assert.match(source, /hashPublicSubmissionRequester\(req, secret\)/);
  assert.match(source, /keyed\("ip:" \+ requesterHash, secret\)/);
  assert.match(source, /Number\(ipLimits\[0\]\?\.hits\) > 10/);
  assert.match(source, /Number\(emailLimits\[0\]\?\.hits\) > 4/);
  assert.doesNotMatch(source, /globalKey|globalLimits/);
});

test("baseline security headers include HSTS and disable unused device permissions", () => {
  const source = readFileSync(new URL("../next.config.mjs", import.meta.url), "utf8");
  assert.match(source, /Strict-Transport-Security/);
  assert.match(source, /max-age=31536000/);
  assert.match(source, /Permissions-Policy/);
  assert.match(source, /camera=\(\), microphone=\(\)/);
  assert.match(source, /X-Content-Type-Options/);
  assert.match(source, /X-Frame-Options/);
});
\n