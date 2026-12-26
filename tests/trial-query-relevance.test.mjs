import test from "node:test";
import assert from "node:assert/strict";
import { matchesTrialSearchIntent } from "../lib/trial-query-relevance.mjs";

test("CAR-T searches require an actual intervention or explicit registry condition", () => {
  assert.equal(matchesTrialSearchIntent({
    title_en: "A phase 1 study of autologous CAR-T cells",
    interventions: ["Autologous CAR-T cell product"],
    conditions: ["Lymphoma"],
    summary_en: "Safety and efficacy study",
  }, "CAR-T"), true);

  assert.equal(matchesTrialSearchIntent({
    title_en: "A study of IgPro20 in adults previously treated with CAR-T and T-cell redirecting therapies",
    interventions: ["IgPro20"],
    conditions: ["Secondary immune deficiency"],
    summary_en: "CAR-T is background treatment, not the study intervention.",
  }, "CAR-T"), false);

  assert.equal(matchesTrialSearchIntent({
    title_en: "A study of a supportive therapy",
    interventions: ["Supportive therapy"],
    conditions: ["CAR-T Cell Therapy"],
  }, "CAR-T"), true);

  assert.equal(matchesTrialSearchIntent({
    title_en: "A study of zilovertamab vedotin",
    interventions: ["Zilovertamab vedotin"],
    conditions: ["B-cell lymphoma"],
    summary_en: "Participants may have received CAR-T therapy before study entry.",
  }, "CAR-T"), false);
});

test("gene therapy searches require an actual gene-therapy intervention or explicit condition", () => {
  assert.equal(matchesTrialSearchIntent({
    title_en: "AAV gene therapy for inherited retinal disease",
    interventions: ["AAV vector"],
    conditions: ["Retinal disease"],
  }, "gene therapy"), true);

  assert.equal(matchesTrialSearchIntent({
    title_en: "Follow-up study of subjects previously enrolled in gene transfer studies",
    interventions: [],
    conditions: ["Cancer"],
    summary_en: "Long-term follow-up after previous gene therapy exposure.",
  }, "gene therapy"), false);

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
