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
  assert.match(searchFunction, /Cached trial detail unavailable; trying the public registry/);
  assert.match(searchFunction, /loadClinicalTrialsRegistryRecord\(normalizedNct\)/);
  assert.doesNotMatch(searchFunction, /retrying trial-only read/);
  assert.doesNotMatch(searchFunction, /const sql = neon\(/);
});


test("NCT detail falls back to the public ClinicalTrials.gov record when Neon is unavailable", () => {
  assert.match(source, /loadClinicalTrialsRegistryRecord/);
  assert.match(source, /https:\/\/clinicaltrials\.gov\/api\/v2\/studies/);
  assert.match(source, /registry_fallback: true/);
  assert.match(source, /Cached trial detail unavailable; trying the public registry/);
  assert.match(source, /changesAvailable: false/);
});

test("registry fallback labels its provenance on the bilingual detail page", () => {
  const page = readFileSync(new URL("../app/[lang]/trial-intelligence/[nctId]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /registryFallback/);
  assert.match(page, /directly from ClinicalTrials\.gov/);
});


test("trial search falls back to the official registry when Neon is unavailable", () => {
  assert.match(source, /searchClinicalTrialsRegistryFallback/);
  assert.ok(source.includes("https://clinicaltrials.gov/api/v2/studies?"));
  assert.match(source, /Trial intelligence search unavailable; trying the public registry/);
  assert.match(source, /registry_fallback: true/);
  const page = readFileSync(new URL("../app/[lang]/trial-intelligence/page.tsx", import.meta.url), "utf8");
  assert.match(page, /registryFallback/);
  assert.match(source, /changesAvailable: false/);
});

test("registry study mapper validates standard NCT identifiers", () => {
  assert.match(source, /!\/\^NCT\\d\{8\}\$\/\.test\(nctId\)/);
});

test("registry search keeps the default query scoped to cell and gene therapy", () => {
  assert.match(source, /cell therapy OR gene therapy OR cell-based therapy OR gene-modified cell/);
  assert.match(source, /LastUpdatePostDate:desc/);
});


test("pipeline page falls back directly to ClinicalTrials.gov when indexed Neon data is unavailable", () => {
  const intelligence = readFileSync(new URL("../lib/intelligence.ts", import.meta.url), "utf8");
  const pipeline = readFileSync(new URL("../app/[lang]/pipeline/page.tsx", import.meta.url), "utf8");
  assert.match(intelligence, /searchClinicalTrialsRegistryFallback\("", 100\)/);
  assert.match(intelligence, /getPipelineStudiesWithStatus/);
  assert.match(pipeline, /pipelineResult\.registryFallback/);
  assert.match(pipeline, /directly from ClinicalTrials\.gov/);
});
