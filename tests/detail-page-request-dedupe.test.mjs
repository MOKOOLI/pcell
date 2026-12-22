import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const scientistPage = readFileSync(new URL("../app/[lang]/scientists/[slug]/page.tsx", import.meta.url), "utf8");
const trialPage = readFileSync(new URL("../app/[lang]/trial-intelligence/[nctId]/page.tsx", import.meta.url), "utf8");

test("scientist detail loader is request-memoized across metadata and page rendering", () => {
  assert.match(scientistPage, /import\s*\{\s*cache\s*\}\s*from\s*["']react["']/);
  assert.match(scientistPage, /const\s+getScientist\s*=\s*cache\(async\s*\(/);
  assert.equal((scientistPage.match(/await getScientist\(slug\)/g) || []).length, 2);
});

test("trial detail loader is request-memoized across metadata and page rendering", () => {
  assert.match(trialPage, /import\s*\{\s*cache\s*\}\s*from\s*["']react["']/);
  assert.match(trialPage, /const\s+loadTrial\s*=\s*cache\(async\s*\(/);
  assert.equal((trialPage.match(/await loadTrial\(lang, nctId\)/g) || []).length, 2);
});
