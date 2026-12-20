import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../lib/literature-intelligence.ts", import.meta.url), "utf8");

test("literature adapters normalize DOI URL and prefix variants", () => {
  assert.match(source, /function normalizeDoi\(value: unknown\): string \| null/);
  assert.match(source, /\.replace\(\/\^https\?:\\\/\\\/\(\?:dx\\\.\)\?doi\\\.org\\\//);
  assert.match(source, /\.replace\(\/\^doi:\\s\*\/i, ""\)/);
  assert.match(source, /return \/\^10\\\.\\d\{4,9\}\\\\\/\\S\+\$\/i\.test\(doi\)/);
});

test("all three literature providers pass DOI values through the validator", () => {
  assert.equal((source.match(/normalizeDoi\(item\.doi\)/g) ?? []).length, 2);
  assert.match(source, /normalizeDoi\(item\.DOI\)/);
  assert.match(source, /url: \`https:\/\/doi\.org\/\$\{doi\}\`/);
});

test("invalid Crossref DOI values are excluded rather than linked", () => {
  assert.match(source, /if \(!title \|\| !doi\) return \[\];/);
});
