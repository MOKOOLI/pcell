import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const investments = readFileSync(new URL("../app/[lang]/investments/page.tsx", import.meta.url), "utf8");
const scientists = readFileSync(new URL("../app/[lang]/scientists/page.tsx", import.meta.url), "utf8");

test("investment metrics do not turn a database outage into zero counts", () => {
  assert.match(investments, /available \? signals\.length : "—"/);
  assert.match(investments, /available \? investors\.length : "—"/);
  assert.match(investments, /available \? companies\.length : "—"/);
  assert.equal((investments.match(/!available\s*\? <div className="intel-empty"/g) || []).length, 4);
});

test("investment collector health remains unknown when database reads fail", () => {
  assert.match(investments, /Data temporarily unavailable/);
  assert.match(investments, /Collector health cannot be checked while the database is unavailable/);
});

test("scientist directory preserves unknown state during database outages", () => {
  assert.match(scientists, /Promise<\{profiles:Profile\[\];available:boolean\}>/);
  assert.match(scientists, /available\?profiles\.length:"—"/);
  assert.match(scientists, /Scientist directory temporarily unavailable/);
  assert.match(scientists, /available \? <ScientistDirectory/);
});