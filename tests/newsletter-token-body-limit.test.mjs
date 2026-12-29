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

test("confirmation token redirects are never cacheable or exposed through referrers", () => {
  const source = readFileSync(new URL("../app/api/newsletter/confirm/route.ts", import.meta.url), "utf8");
  const getHandler = source.slice(source.indexOf("export async function GET"), source.indexOf("export async function POST"));
  for (const header of ["Cache-Control", "Referrer-Policy", "X-Robots-Tag"]) {
    assert.equal([...getHandler.matchAll(new RegExp(`response\\.headers\\.set\\(\\\"${header}`, "g"))].length, 2, `${header} must be set on both redirect branches`);
  }
  assert.match(getHandler, /no-store/);
  assert.match(getHandler, /no-referrer/);
});
