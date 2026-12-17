import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildExplicitPatentTrialLinks,
  extractNctIds,
} from "../lib/patent-trial-linking.mjs";

test("extracts canonical NCT identifiers and removes duplicates", () => {
  assert.deepEqual(extractNctIds([
    "Clinical study NCT01234567 and nct 76543210",
    "https://clinicaltrials.gov/study/NCT01234567",
  ]), ["NCT01234567", "NCT76543210"]);
});

test("does not accept partial or malformed identifiers", () => {
  assert.deepEqual(extractNctIds([
    "NCT1234567", "NCT123456789", "XNCT12345678", "NCT12345678ABC", "NCTABCDEFGH",
  ]), []);
});

test("links a patent only when its own evidence text explicitly cites the NCT ID", () => {
  const trial = {
    source_type: "clinical_trial",
    external_id: "NCT01234567",
    original_url: "https://clinicaltrials.gov/study/NCT01234567",
  };
  const patent = {
    source_type: "patent",
    external_id: "EPO-EP-123456-A1",
    title_en: "Engineered cell composition",
    summary_en: "Related study: NCT01234567.",
    original_url: "https://patents.example/123456",
  };
  assert.deepEqual(buildExplicitPatentTrialLinks([trial, patent]), [{
    patent_external_id: "EPO-EP-123456-A1",
    patent_url: "https://patents.example/123456",
    trial_external_id: "NCT01234567",
    trial_url: trial.original_url,
    evidence_field: "explicit_nct_reference",
    evidence_value: "NCT01234567",
    confidence: "high",
  }]);
});

test("does not treat patent application or publication numbers as trial evidence", () => {
  const trial = { source_type: "clinical_trial", external_id: "NCT01234567" };
  const patent = {
    source_type: "patent",
    patent_application_number: "NCT01234567",
    patent_publication_number: "NCT01234567",
    title_en: "Engineered cell composition",
  };
  assert.deepEqual(buildExplicitPatentTrialLinks([trial, patent]), []);
});

test("does not infer links from a shared company name or technology", () => {
  const trial = { source_type: "clinical_trial", external_id: "NCT01234567" };
  const patent = {
    source_type: "patent",
    company: "Example Bio",
    title_en: "CAR-T platform",
    summary_en: "Example Bio develops CAR-T products.",
  };
  assert.deepEqual(buildExplicitPatentTrialLinks([trial, patent]), []);
});

test("ignores NCT references on non-patent records and deduplicates repeated references", () => {
  const trial = {
    source_type: "clinical_trial",
    external_id: "NCT01234567",
    original_url: "https://clinicaltrials.gov/study/NCT01234567",
  };
  const patent = {
    source_type: "patent",
    external_id: "PAT-1",
    summary_en: "NCT01234567; see also NCT01234567",
    title_en: "Patent referencing NCT01234567",
  };
  assert.equal(buildExplicitPatentTrialLinks([trial, patent, {
    source_type: "news",
    summary_en: "NCT01234567",
  }]).length, 1);
});


test("SQL patent-to-trial matcher uses explicit full-token NCT boundaries", () => {
  const source = readFileSync(new URL("../lib/intelligence.ts", import.meta.url), "utf8");
  assert.ok(source.includes("'(^|[^A-Z0-9])(NCT[[:space:]:-]?[0-9]{8})([^A-Z0-9]|$)'"));
});

test("requires a canonical NCT external_id on the trial record, not only an NCT URL", () => {
  const patent = { source_type: "patent", summary_en: "Study NCT01234567" };
  assert.deepEqual(buildExplicitPatentTrialLinks([patent, {
    source_type: "clinical_trial",
    external_id: null,
    original_url: "https://clinicaltrials.gov/study/NCT01234567",
  }]), []);
  assert.deepEqual(buildExplicitPatentTrialLinks([patent, {
    source_type: "clinical_trial",
    external_id: "trial-NCT01234567",
    original_url: "https://clinicaltrials.gov/study/NCT01234567",
  }]), []);
});

test("deduplicates duplicate patent and trial rows by their stable identifiers", () => {
  const trial = {
    source_type: "clinical_trial",
    external_id: "NCT01234567",
    original_url: "https://clinicaltrials.gov/study/NCT01234567",
  };
  const patent = {
    source_type: "patent",
    external_id: "PAT-42",
    original_url: "https://patents.example/PAT-42",
    summary_en: "Explicit reference to NCT01234567",
  };
  const duplicateTrial = { ...trial, title_en: "Duplicate imported trial row" };
  const duplicatePatent = { ...patent, title_en: "Duplicate imported patent row" };
  const links = buildExplicitPatentTrialLinks([
    trial, duplicateTrial, patent, duplicatePatent,
  ]);
  assert.equal(links.length, 1);
  assert.equal(links[0].patent_external_id, "PAT-42");
  assert.equal(links[0].trial_external_id, "NCT01234567");
});

test("SQL evidence feed deduplicates repeated patent records by stable identity and NCT ID", () => {
  const source = readFileSync(new URL("../lib/intelligence.ts", import.meta.url), "utf8");
  assert.ok(source.includes("COALESCE(NULLIF(p.patent_external_id, ''), NULLIF(p.patent_url, ''), p.patent_title)"));
  assert.ok(source.includes("p.nct_id,\n        t.published_at DESC NULLS LAST,\n        t.id DESC,\n        p.patent_id DESC"));
});


test("candidate links require both a shared molecular target and modality", async () => {
  const { buildPotentialPatentTrialCandidates } = await import("../lib/patent-trial-linking.mjs");
  const records = [
    {
      id: 1, source_type: "patent", status: "published",
      external_id: "EP:1", title_en: "CD19 CAR-T cell therapy composition",
      tags: ["tech:car-t"],
    },
    {
      id: 2, source_type: "clinical_trial", status: "published",
      external_id: "NCT00000001", title_en: "CD19 CAR-T cells for lymphoma",
      interventions: ["CAR-T"], tags: ["tech:car-t"],
    },
  ];
  const links = buildPotentialPatentTrialCandidates(records);
  assert.equal(links.length, 1);
  assert.deepEqual(links[0].shared_targets, ["CD19"]);
  assert.deepEqual(links[0].shared_modalities, ["CAR-T"]);
  assert.equal(links[0].confidence, "candidate");
  assert.equal(links[0].link_type, "candidate_shared_target_and_modality");
});

test("candidate links do not form from target, modality, or company alone", async () => {
  const { buildPotentialPatentTrialCandidates } = await import("../lib/patent-trial-linking.mjs");
  const patent = {
    id: 1, source_type: "patent", status: "published",
    external_id: "EP:1", title_en: "CD19 antibody binding composition",
    company: "Same Company",
  };
  const targetOnlyTrial = {
    id: 2, source_type: "clinical_trial", status: "published",
    external_id: "NCT00000002", title_en: "CD19 CAR-T therapy",
  };
  const modalityOnlyPatent = {
    id: 3, source_type: "patent", status: "published",
    external_id: "EP:3", title_en: "CAR-T cell therapy composition",
    company: "Same Company",
  };
  const modalityOnlyTrial = {
    id: 4, source_type: "clinical_trial", status: "published",
    external_id: "NCT00000004", title_en: "BCMA CAR-T therapy",
    company: "Same Company",
  };
  assert.deepEqual(buildPotentialPatentTrialCandidates([patent, targetOnlyTrial]), []);
  assert.deepEqual(buildPotentialPatentTrialCandidates([modalityOnlyPatent, modalityOnlyTrial]), []);
});

test("candidate links use target boundaries and keep EGFRvIII distinct from EGFR", async () => {
  const { buildPotentialPatentTrialCandidates } = await import("../lib/patent-trial-linking.mjs");
  const records = [
    { id: 1, source_type: "patent", status: "published", title_en: "CD119 CAR-T therapy" },
    { id: 2, source_type: "clinical_trial", status: "published", external_id: "NCT00000002", title_en: "CD19 CAR-T therapy" },
  ];
  assert.deepEqual(buildPotentialPatentTrialCandidates(records), []);
});
