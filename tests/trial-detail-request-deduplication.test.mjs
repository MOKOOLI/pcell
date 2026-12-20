import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/[lang]/trial-intelligence/[nctId]/page.tsx", import.meta.url), "utf8");

test("trial detail data loader is request-memoized across metadata and page rendering", () => {
  assert.match(page, /import\s*\{\s*cache\s*\}\s*from\s*["']react["']/);
  assert.match(page, /const\s+loadTrial\s*=\s*cache\(async\s*\(/);
  assert.equal((page.match(/await loadTrial\(lang, nctId\)/g) || []).length, 2);
});
