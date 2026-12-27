import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("scientist profile linking uses a bounded streaming JSON reader", async () => {
  const route = await readFile(new URL("../app/api/connect/profile-link/route.ts", import.meta.url), "utf8");
  assert.match(route, /readLimitedJsonBody/);
  assert.match(route, /MAX_BODY_BYTES\s*=\s*2_048/);
  assert.match(route, /readLimitedJsonBody\(req,\s*MAX_BODY_BYTES\)/);
  assert.doesNotMatch(route, /req\.json\s*\(/);
  assert.match(route, /REQUEST_TOO_LARGE/);
  assert.match(route, /INVALID_JSON/);
});
