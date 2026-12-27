import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("editorial scientific question moderation uses a bounded streaming JSON reader", async () => {
  const route = await readFile(new URL("../app/api/editorial/scientific-questions/route.ts", import.meta.url), "utf8");
  assert.match(route, /readLimitedJsonBody/);
  assert.match(route, /readLimitedJsonBody\(req,\s*6000\)/);
  assert.doesNotMatch(route, /req\.json\s*\(/);
  assert.match(route, /REQUEST_TOO_LARGE/);
  assert.match(route, /INVALID_JSON/);
});
