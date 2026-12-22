import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source = readFileSync(new URL("./mobile-production-smoke.mjs", import.meta.url), "utf8");
test("mobile production smoke retries transient server failures with bounded waits", () => {
  assert.match(source, /for \(let attempt = 1; attempt <= 5; attempt\+\+\)/);
  assert.match(source, /timeout: 30000/);
  assert.match(source, /Math\.min\(1500 \* attempt, 6000\)/);
  assert.match(source, /response\.status\(\) >= 200 && response\.status\(\) < 400/);
  assert.match(source, /\[401, 403, 404\]\.includes\(response\.status\(\)\)/);
});
