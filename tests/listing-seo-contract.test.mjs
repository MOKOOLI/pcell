import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sitemap = read("../app/sitemap.ts");
const listings = [
  ["companies", read("../app/[lang]/companies/page.tsx")],
  ["products", read("../app/[lang]/products/page.tsx")],
  ["trial-intelligence", read("../app/[lang]/trial-intelligence/page.tsx")],
];

test("primary intelligence directories expose unique metadata and canonical URLs", () => {
  for (const [route, source] of listings) {
    assert.match(source, /export async function generateMetadata/ , route);
    assert.match(source, /description/ , route);
    assert.match(source, /alternates:\s*\{\s*canonical/ , route);
    assert.match(source, /languages:\s*\{\s*fa:\s*"\/fa\//, `${route}: Persian alternate`);
    assert.match(source, /en:\s*"\/en\//, `${route}: English alternate`);
    assert.match(source, new RegExp("https://gcelltherapy\\.ir.*\\$\\{canonical\\}"), route);
  }
});

test("primary intelligence directories remain discoverable in both sitemap locales", () => {
  for (const route of ["/companies", "/products", "/trial-intelligence"]) {
    assert.ok(sitemap.includes(`"${route}"`), route);
  }
  assert.match(sitemap, /fa: `\$\{SITE_URL\}\/fa\$\{route\}`/);
  assert.match(sitemap, /en: `\$\{SITE_URL\}\/en\$\{route\}`/);
});
