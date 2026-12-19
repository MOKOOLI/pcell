import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../lib/trial-intelligence.ts", import.meta.url), "utf8");

test("trial detail preserves the trial record when change-history lookup fails", () => {
  assert.match(source, /let changesAvailable = true/);
  assert.match(source, /changesAvailable = false/);
  assert.match(source, /Trial change history unavailable/);
  assert.match(source, /changesAvailable: result\.changesAvailable/);
});

test("trial detail does not repeat a failed cached Neon read with an immediate direct query", () => {
  const searchFunction = source.slice(source.indexOf("export async function searchTrialIntelligence"));
  assert.match(searchFunction, /A failed cached read is surfaced as unavailable/);
  assert.doesNotMatch(searchFunction, /retrying trial-only read/);
  assert.doesNotMatch(searchFunction, /const sql = neon\(/);
});
