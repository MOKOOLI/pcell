import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const routes = [
  {
    path: "../app/api/newsletter/confirm/route.ts",
    limit: /readLimitedJsonBody\(req,\s*2048\)/,
    label: "confirmation"
  },
  {
    path: "../app/api/newsletter/unsubscribe/route.ts",
    limit: /readLimitedJsonBody\(req,\s*1024\)/,
    label: "unsubscribe"
  }
];

for (const route of routes) {
  test(`newsletter ${route.label} endpoint enforces a streamed JSON byte limit`, () => {
    const source = readFileSync(new URL(route.path, import.meta.url), "utf8");
    assert.match(source, /readLimitedJsonBody/);
    assert.match(source, route.limit);
    assert.match(source, /REQUEST_TOO_LARGE/);
    assert.match(source, /Cache-Control/);
    assert.doesNotMatch(source, /req\.json\s*\(/);
  });
}
