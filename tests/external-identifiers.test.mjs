import test from "node:test";
import assert from "node:assert/strict";
import { extractExplicitRecordIdentifiers } from "../lib/external-identifiers.mjs";

test("extracts explicit DOI, PMID and NCT identifiers from indexed source fields", () => {
  const result = extractExplicitRecordIdentifiers({
    title: "Study with DOI 10.1016/j.cell.2026.01.012",
    summary: "Related record PMID: 12345678 and trial NCT01234567.",
    url: "https://example.org/article",
  });
  assert.deepEqual(result, {
    dois: ["10.1016/j.cell.2026.01.012"],
    pmids: ["12345678"],
    ncts: ["NCT01234567"],
  });
});

test("uses an explicit PubMed URL as a PMID reference", () => {
  const result = extractExplicitRecordIdentifiers({
    title: "Indexed paper",
    url: "https://pubmed.ncbi.nlm.nih.gov/98765432/",
  });
  assert.deepEqual(result.pmids, ["98765432"]);
});

test("does not infer identifiers from generic numbers or company names", () => {
  const result = extractExplicitRecordIdentifiers({
    title: "CAR-T company raises 2026 funding",
    summary: "Phase 2 study enrolled 120 participants.",
    url: "https://example.org/story/2026",
  });
  assert.deepEqual(result, { dois: [], pmids: [], ncts: [] });
});

test("normalizes NCT separators and de-duplicates repeated references", () => {
  const result = extractExplicitRecordIdentifiers({
    title: "NCT-01234567",
    summary: "NCT 01234567 and NCT:01234567",
  });
  assert.deepEqual(result.ncts, ["NCT01234567"]);
});

test("reads an explicit PMID stored in the source external ID field", () => {
  const result = extractExplicitRecordIdentifiers({
    title: "Indexed source record",
    externalId: "PMID: 7654321",
  });
  assert.deepEqual(result.pmids, ["7654321"]);
});
