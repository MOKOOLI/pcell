import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../app/[lang]/scientists/[slug]/page.tsx", import.meta.url), "utf8");

test("scientist detail metadata and page share a request-cached profile lookup", () => {
  assert.match(source, /import\s*\{\s*cache\s*\}\s*from\s*["']react["']/);
  assert.match(source, /const\s+loadScientist\s*=\s*cache\(async\s*\(slug:\s*string\)\s*=>\s*getScientist\(slug\)\)/);
  assert.equal((source.match(/await loadScientist\(slug\)/g) || []).length, 2);
  assert.doesNotMatch(source, /await getScientist\(slug\)/);
});

test("scientist detail exposes canonical, bilingual alternates and Open Graph URL", () => {
  assert.match(source, /alternates:\s*\{/);
  assert.match(source, /canonical,/);
  assert.match(source, /fa:\s*`\/fa\/scientists\/\$\{encodeURIComponent\(person\.public_slug\)\}`/);
  assert.match(source, /en:\s*`\/en\/scientists\/\$\{encodeURIComponent\(person\.public_slug\)\}`/);
  assert.match(source, /url:\s*`https:\/\/gcelltherapy\.ir\$\{canonical\}`/);
});

test("scientist detail provides a language switch for the same profile", () => {
  assert.match(source, /\$\{fa \? "en" : "fa"\}\/scientists\/\$\{encodeURIComponent\(person\.public_slug\)\}/);
});
