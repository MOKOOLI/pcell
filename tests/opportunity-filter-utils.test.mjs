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


import { normalizeSubmittedOpportunityModalities } from "../lib/opportunity-filter-utils.mjs";

test("canonicalizes common free-text modality aliases from public submissions", () => {
  assert.deepEqual(normalizeSubmittedOpportunityModalities([
    "CAR T", "mesenchymal stromal cell", "adeno-associated virus",
    "extracellular vesicles", "custom engineered cell therapy",
  ]), ["CAR-T", "MSC", "AAV", "Exosome/EV", "custom engineered cell therapy"]);
});

test("deduplicates modality aliases and enforces the supported list bound", () => {
  assert.deepEqual(normalizeSubmittedOpportunityModalities(["CAR-T", "car t", "", 4]), ["CAR-T"]);
  assert.equal(normalizeSubmittedOpportunityModalities(Array.from({length: 20}, (_, i) => "custom " + i)).length, 12);
});
