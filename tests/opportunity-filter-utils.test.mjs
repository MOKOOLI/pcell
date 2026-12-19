import test from "node:test";
import assert from "node:assert/strict";
import { OPPORTUNITY_MODALITIES, normalizeOpportunityModality } from "../lib/opportunity-filter-utils.mjs";

test("normalizes supported opportunity modalities without case sensitivity", () => {
  assert.equal(normalizeOpportunityModality("car-t"), "CAR-T");
  assert.equal(normalizeOpportunityModality("  gene therapy "), "Gene therapy");
  assert.equal(normalizeOpportunityModality("Exosome/EV"), "Exosome/EV");
});

test("rejects unknown, oversized, and non-string modality filters", () => {
  assert.equal(normalizeOpportunityModality("unrestricted search"), "");
  assert.equal(normalizeOpportunityModality("x".repeat(81)), "");
  assert.equal(normalizeOpportunityModality(null), "");
  assert.ok(OPPORTUNITY_MODALITIES.length >= 10);
});
