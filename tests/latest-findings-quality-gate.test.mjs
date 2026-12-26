import test from "node:test";
import assert from "node:assert/strict";
import { isHighSignalCgtFinding } from "../lib/cgt-relevance.mjs";

const now = Date.parse("2026-12-26T12:00:00.000Z");
const base = {
  title_en: "CD19 CAR-T therapy for relapsed B-cell lymphoma",
  summary_en: "A clinical study of engineered T cells expressing a chimeric antigen receptor.",
  source_type: "journal",
  source_name: "Example Journal",
  original_url: "https://doi.org/10.1000/example",
  published_at: "2026-10-10",
};

test("accepts recent, specific CGT findings with traceable source metadata", () => {
  assert.equal(isHighSignalCgtFinding(base, now), true);
  assert.equal(isHighSignalCgtFinding({
    ...base,
    title_en: "Cell Therapy: CAR-T manufacturing and potency controls",
  }, now), true);
});

test("rejects generic standalone category titles that do not identify a finding", () => {
  for (const title of ["Cell Therapy", "Gene Therapy", "Stem Cell Therapy", "Regenerative Medicine"]) {
    assert.equal(isHighSignalCgtFinding({ ...base, title_en: title }, now), false, title);
  }
});

test("rejects stale, undated, future-dated or untraceable records", () => {
  assert.equal(isHighSignalCgtFinding({ ...base, published_at: "2020-05-01" }, now), false);
  assert.equal(isHighSignalCgtFinding({ ...base, published_at: null }, now), false);
  assert.equal(isHighSignalCgtFinding({ ...base, published_at: "2027-01-10" }, now), false);
  assert.equal(isHighSignalCgtFinding({ ...base, original_url: "" }, now), false);
  assert.equal(isHighSignalCgtFinding({ ...base, original_url: "javascript:alert(1)" }, now), false);
  assert.equal(isHighSignalCgtFinding({ ...base, source_name: "" }, now), false);
});

test("rejects records without explicit CGT evidence or a supported record type", () => {
  assert.equal(isHighSignalCgtFinding({ ...base, title_en: "A general oncology cohort study", summary_en: "No cell or gene therapy modality is described." }, now), false);
  assert.equal(isHighSignalCgtFinding({ ...base, source_type: "social_post" }, now), false);
});

test("accepts current clinical registry records with an identifiable modality", () => {
  assert.equal(isHighSignalCgtFinding({
    ...base,
    title_en: "AAV gene therapy for inherited retinal disease",
    source_type: "clinical_trial",
    source_name: "ClinicalTrials.gov",
    original_url: "https://clinicaltrials.gov/study/NCT01234567",
    published_at: "2026-12-22",
  }, now), true);
});
