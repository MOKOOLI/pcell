import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const grants = read("../app/[lang]/grants/page.tsx");
const radar = read("../app/[lang]/radar/page.tsx");
const competitive = read("../app/[lang]/competitive-intelligence/page.tsx");
const breakthroughs = read("../app/[lang]/breakthroughs/page.tsx");
const alerts = read("../app/[lang]/alerts/page.tsx");
const briefing = read("../app/[lang]/briefing/page.tsx");

test("grant dashboard does not show false zero metrics when its index is unavailable", () => {
  assert.match(grants, /result\.available \? grants\.length : "—"/);
  assert.match(grants, /result\.available \? posted : "—"/);
  assert.match(grants, /result\.available \? forecasted : "—"/);
  assert.match(grants, /!result\.available/);
});

test("global radar preserves unknown internal-feed and Grants.gov counts", () => {
  assert.match(radar, /available: boolean/);
  assert.match(radar, /available: false/);
  assert.match(radar, /available: true/);
  assert.match(radar, /signalsAvailable \? news\.length : "—"/);
  assert.match(radar, /signalsAvailable \? latest\.length : "—"/);
  assert.match(radar, /signalsAvailable \? deals\.length : "—"/);
  assert.match(radar, /providers\.grantsGov\.status === "available"/);
  assert.match(radar, /Unknown while database unavailable/);
});

test("competitive intelligence falls back to public trial records and discloses reduced coverage", () => {
  assert.match(competitive, /getPipelineStudiesWithStatus/);
  assert.match(competitive, /pipeline\.registryFallback/);
  assert.match(competitive, /does not include PCELL archive tags or history/);
  assert.match(competitive, /pipeline\.available \? nf\.format\(studies\.length\) : "—"/);
});

test("breakthrough dashboard does not present unavailable index data as zero", () => {
  assert.match(breakthroughs, /getItemsWithStatus/);
  assert.match(breakthroughs, /!available\?/);
  assert.match(breakthroughs, /available\?total:"—"/);
  assert.match(breakthroughs, /available\?products\.length:"—"/);
});

test("trial-change monitor distinguishes an unavailable database from no recorded changes", () => {
  assert.match(alerts, /getEvents\(\): Promise<\{ events: Event\[\]; available: boolean \}>/);
  assert.match(alerts, /available \? events\.length : "—"/);
  assert.match(alerts, /!available \?/);
});

test("daily briefing distinguishes an unavailable database from an ungenerated report", () => {
  assert.match(briefing, /available:boolean/);
  assert.match(briefing, /briefing\.available/);
  assert.match(briefing, /daily briefing status cannot be verified/);
  assert.match(briefing, /No briefing has been generated yet/);
});
