import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("public section metadata covers localized intelligence routes and canonical alternates", async () => {
  const source = await readFile(new URL("../lib/section-metadata.ts", import.meta.url), "utf8");
  for (const route of [
    "literature", "evidence", "delivery", "pipeline", "registries", "alerts", "radar",
    "briefing", "companies", "funding", "competitive-intelligence", "iran",
    "collaborations", "sources", "sponsorship", "newsletter",
  ]) assert.ok(source.includes(`${route}:`), `missing localized metadata: ${route}`);
  assert.match(source, /alternates:\s*\{ canonical, languages:/);
  assert.match(source, /https:\/\/gcelltherapy\.ir/);
});
