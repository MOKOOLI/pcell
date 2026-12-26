import test from "node:test";
import assert from "node:assert/strict";
import { matchesTrialSearchIntent } from "../lib/trial-query-relevance.mjs";

test("CAR-T searches require an intervention or credible interventional title evidence", () => {
  assert.equal(matchesTrialSearchIntent({
    title_en: "A phase 1 study of autologous CAR-T cells",
    study_type: "INTERVENTIONAL",
    interventions: ["Autologous CAR-T cell product"],
    conditions: ["Lymphoma"],
  }, "CAR-T"), true);

  assert.equal(matchesTrialSearchIntent({
    title_en: "A study of IgPro20 in adults with secondary immune deficiencies treated with CAR-T and T-cell redirecting therapies",
    study_type: "INTERVENTIONAL",
    interventions: ["IgPro20"],
    conditions: ["Secondary immune deficiency"],
  }, "CAR-T"), false);

  assert.equal(matchesTrialSearchIntent({
    title_en: "A phase 1 study of a CAR-T cell product",
    study_type: "INTERVENTIONAL",
    interventions: ["Investigational cell product"],
    conditions: ["Lymphoma"],
  }, "CAR-T"), true);

  assert.equal(matchesTrialSearchIntent({
    title_en: "A study of zilovertamab vedotin",
    interventions: ["Zilovertamab vedotin"],
    conditions: ["B-cell lymphoma"],
    summary_en: "Participants may have received CAR-T therapy before study entry.",
  }, "CAR-T"), false);
});

test("gene therapy searches retain named-product interventional trials but reject follow-up and background mentions", () => {
  assert.equal(matchesTrialSearchIntent({
    title_en: "AAV gene therapy for inherited retinal disease",
    study_type: "INTERVENTIONAL",
    interventions: ["ST-920"],
    conditions: ["Fabry Disease"],
  }, "gene therapy"), true);

  assert.equal(matchesTrialSearchIntent({
    title_en: "Long-Term Follow up of Patients Undergoing Hematopoietic Stem Cell Transplantation, Cellular Therapy, or Gene Therapy",
    study_type: "OBSERVATIONAL",
    interventions: [],
    conditions: ["Genetic Therapy"],
  }, "gene therapy"), false);

  assert.equal(matchesTrialSearchIntent({
    title_en: "Production of Human Inner Ear Organoids to Accelerate Gene Therapy for Genetic Hearing Loss",
    study_type: "OBSERVATIONAL",
    interventions: [],
    conditions: ["Hearing Disorders"],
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

test("IgPro20 supportive-care studies are not CAR-T treatment trials", () => {
  assert.equal(matchesTrialSearchIntent({
    title_en: "Single-arm Study of IgPro20 in Adults With Secondary Immune Deficiencies Due to Hematologic Malignancies Treated With B-cell Targeting Chimeric Antigen Receptor T-cell and T-cell Redirecting Therapies",
    study_type: "INTERVENTIONAL",
    interventions: ["IgPro20"],
    conditions: ["Secondary immune deficiency"],
    summary_en: "This study evaluates immunoglobulin replacement in people previously treated with CAR-T.",
  }, "CAR-T"), false);
});
