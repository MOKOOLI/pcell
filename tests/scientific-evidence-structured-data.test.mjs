import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const literature = read("../app/[lang]/literature/page.tsx");
const evidence = read("../app/[lang]/evidence/page.tsx");

test("literature search exposes localized SearchResultsPage JSON-LD", () => {
  assert.match(literature, /"@type":\s*"SearchResultsPage"/);
  assert.match(literature, /"@type":\s*"SearchAction"/);
  assert.match(literature, /"@type": "ItemList"/);
  assert.match(literature, /numberOfItems: data\.works\.length/);
  assert.match(literature, /itemListElement: data\.works\.map/);
  assert.match(literature, /query-input/);
  assert.match(literature, /application\/ld\+json/);
  assert.match(literature, /inLanguage:\s*lang/);
  assert.match(literature, /gcelltherapy\.ir\/\$\{lang\}\/literature/);
});

test("evidence map exposes localized CollectionPage JSON-LD", () => {
  assert.match(evidence, /"@type":"CollectionPage"/);
  assert.match(evidence, /application\/ld\+json/);
  assert.match(evidence, /inLanguage:lang/);
  assert.match(evidence, /gcelltherapy\.ir\/\$\{lang\}\/evidence/);
  assert.match(evidence, /"@type":"WebSite"/);
});
