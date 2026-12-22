import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const config = readFileSync(new URL("../next.config.mjs", import.meta.url), "utf8");

test("global security headers protect content types, referrers and framing", () => {
  assert.match(config, /X-Content-Type-Options.*nosniff/);
  assert.match(config, /Referrer-Policy.*strict-origin-when-cross-origin/);
  assert.match(config, /X-Frame-Options.*SAMEORIGIN/);
  assert.match(config, /source: "\/:path\*"/);
});