import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../lib/literature-intelligence.ts", import.meta.url), "utf8");

test("literature DOI normalization accepts URL and doi: prefix forms", () => {
  assert.ok(source.includes("function normalizeDoi(value: unknown): string | null"));
  assert.ok(source.includes(String.raw\`    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")\`));
  assert.ok(source.includes(String.raw\`    .replace(/^doi:\s*/i, "")\`));
  assert.ok(source.includes(String.raw\`  return /^10\.\d{4,9}\/\S+$/i.test(doi) ? doi.toLowerCase() : null;\`));
});

test("all three literature providers pass DOI values through the validator", () => {
  assert.equal((source.match(/normalizeDoi\(item\.doi\)/g) ?? []).length, 2);
  assert.ok(source.includes("normalizeDoi(item.DOI)"));
  assert.ok(source.includes("url: \`https://doi.org/\${doi}\`"));
});

test("invalid Crossref DOI values are excluded rather than linked", () => {
  assert.ok(source.includes("if (!title || !doi) return [];"));
});
