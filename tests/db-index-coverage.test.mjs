import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const db = readFileSync(new URL("../lib/db.ts", import.meta.url), "utf8");
const home = readFileSync(new URL("../app/[lang]/page.tsx", import.meta.url), "utf8");

test("homepage feed scans beyond an arbitrary four-times overfetch when relevance is sparse", () => {
  assert.match(db, /const batchSize = 1000/);
  assert.match(db, /const scanLimit = 10000/);
  assert.match(db, /relevant\.push\(\.\.\.batch\.filter\(isCgtRelevantEvent\)\)/);
});

test("index and homepage relevance checks include structured clinical evidence", () => {
  assert.match(db, /conditions,interventions/);
  assert.match(home, /indexMetrics\.sampled/);
});

test("homepage does not present a capped index scan as an exact total", () => {
  assert.match(db, /sampled: rows\.length === 10000/);
  assert.match(home, /at least · 10,000-record scan cap reached/);
  assert.match(home, /حداقل رکورد مرتبط/);
  assert.match(home, /Not observed in sample/);
  assert.match(home, /sample lower bound/);
});

test("database outage is not represented as an empty index", () => {
  assert.match(db, /getItemsWithStatus/);
  assert.match(db, /available: false/);
  assert.match(db, /available: true/);
  assert.match(home, /feedResult\.available/);
  assert.match(home, /This does not mean records were deleted or the index is empty/);
  assert.match(home, /داده‌ها حذف نشده‌اند/);
});

test("homepage and index reads narrow the transferred SQL candidate set before applying canonical relevance", () => {
  assert.equal((db.match(/concat_ws\(' '/g) || []).length, 3);
  assert.equal((db.match(/COALESCE\(tags, ARRAY\[\]::text\[\]\) && ARRAY\[/g) || []).length, 3);
  assert.match(db, /mesenchymal\|msc\.\{0,45\}/);
  assert.match(db, /سلول\[\[:space:\]‌-\]\*بنیادی/);
  assert.match(db, /batch\.filter\(isCgtRelevantEvent\)/);
  assert.match(db, /rows as any\[\]\)\.filter\(isCgtRelevantEvent\)/);
});
