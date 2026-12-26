import test from "node:test";
import assert from "node:assert/strict";
import { matchesTrialSearchIntent } from "../lib/trial-query-relevance.mjs";

test("CAR-T searches require evidence in the study title or intervention", () => {
  assert.equal(matchesTrialSearchIntent({
    title_en: "A phase 1 study of autologous CAR-T cells",
    interventions: ["Autologous CAR-T cell product"],
    conditions: ["Lymphoma"],
    summary_en: "Safety and efficacy study",
  }, "CAR-T"), true);

  assert.equal(matchesTrialSearchIntent({
    title_en: "A study of zilovertamab vedotin",
    interventions: ["Zilovertamab vedotin"],
    conditions: ["B-cell lymphoma"],
    summary_en: "Participants may have received CAR-T therapy before study entry.",
  }, "CAR-T"), false);
});

test("gene therapy searches reject incidental mentions outside structured fields", () => {
  assert.equal(matchesTrialSearchIntent({
    title_en: "AAV gene therapy for inherited retinal disease",
    interventions: ["AAV vector"],
    conditions: ["Retinal disease"],
  }, "gene therapy"), true);

  assert.equal(matchesTrialSearchIntent({
    title_en: "A study of standard chemotherapy in patients with cancer",
    interventions: ["Standard chemotherapy"],
    conditions: ["Cancer"],
    summary_en: "Participants may have received gene therapy before study entry.",
  }, "gene therapy"), false);
});

test("broad discovery accepts relevant CGT trials and rejects unrelated oncology", () => {
  assert.equal(matchesTrialSearchIntent({
    title_en: "Allogeneic hematopoietic stem cell transplantation",
    interventions: ["Stem cell transplant"],
    conditions: ["Leukemia"],
  }), true);
  assert.equal(matchesTrialSearchIntent({
    title_en: "A study of standard chemotherapy",
    interventions: ["Chemotherapy"],
    conditions: ["Lymphoma"],
    summary_en: "General oncology study",
  }), false);
});
