import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const component = await readFile(new URL("../components/SourceCatalogFallback.tsx", import.meta.url), "utf8");
const page = await readFile(new URL("../app/[lang]/sources/page.tsx", import.meta.url), "utf8");

test("source health outage keeps a curated official directory visible", () => {
  assert.match(page, /<SourceCatalogFallback lang=\{lang\} \/>/);
  assert.match(component, /PCELL official source directory/);
  assert.match(component, /فهرست منابع رسمی PCELL/);
});

test("fallback links only to primary source domains and labels live status unverified", () => {
  const urls = [...component.matchAll(/url: "(https:\/\/[^"]+)"/g)].map((match) => match[1]);
  assert.equal(urls.length, 12);
  for (const url of urls) {
    const hostname = new URL(url).hostname;
    assert.ok(!/(google|wikipedia|linkedin|researchgate|news)/i.test(hostname), `unexpected non-primary host: ${hostname}`);
  }
  assert.match(component, /Live status: unverified/);
  assert.match(component, /وضعیت زنده: تأییدنشده/);
  assert.match(component, /unavailable metrics do not mean/i);
});
