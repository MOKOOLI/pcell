import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../db/migrations/20261217_04_production_core_intelligence_tables.sql", import.meta.url), "utf8");

test("production parity migration creates collector, editorial and newsletter tables", () => {
  for (const table of [
    "story_evidence_groups", "intelligence_entities", "story_entity_links",
    "entity_alias_candidates", "editorial_queue", "newsletter_subscribers",
    "newsletter_rate_limits", "newsletter_campaigns", "newsletter_campaign_events",
    "newsletter_campaign_dispatches", "newsletter_campaign_deliveries",
  ]) {
    assert.match(sql, new RegExp("CREATE TABLE IF NOT EXISTS " + table + "\\b"));
  }
});

test("production parity migration is additive and idempotent", () => {
  assert.doesNotMatch(sql, /\\bDROP\\s+(TABLE|COLUMN|INDEX)\\b/i);
  assert.doesNotMatch(sql, /\\bTRUNCATE\\b/i);
  assert.doesNotMatch(sql, /\\bDELETE\\s+FROM\\b/i);
  assert.doesNotMatch(sql, /\\bUPDATE\\s+news_items\\b/i);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS idx_story_entity_links_entity/);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_status_created/);
});
