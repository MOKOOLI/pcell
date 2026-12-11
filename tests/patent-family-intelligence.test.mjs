import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizePatentIdentifier,
  classifyPatentIdentity,
  groupPatentRecordsByExactIdentity,
  summarizePatentFamilyReadiness,
} from "../lib/patent-family-intelligence.mjs";

test("normalizes patent identifiers without changing their alphanumeric identity", () => {
  assert.equal(normalizePatentIdentifier(" US 2024-0123456 A1 "), "US20240123456A1");
  assert.equal(normalizePatentIdentifier(""), null);
});

test("does not mistake publication or application identifiers for family IDs", () => {
  const result = classifyPatentIdentity({
    patent_application_number: "US 18/123,456",
    patent_publication_number: "US20240123456A1",
  });
  assert.equal(result.identityStatus, "publication_identifier_only");
  assert.equal(result.familyVerified, false);
  assert.equal(result.requiresFamilyLookup, true);
});

test("only a source-reported family identifier marks family identity verified", () => {
  const result = classifyPatentIdentity({ patent_family_id: "DOCDB-12345" });
  assert.equal(result.identityStatus, "source_reported_family_id");
  assert.equal(result.familyIdReported, true);
  assert.equal(result.familyVerified, false);
});

test("classifies EPO OPS family IDs as DOCDB simple, not INPADOC extended", () => {
  const result = classifyPatentIdentity({
    patent_family_id: "037717388",
    patent_family_source: "EPO OPS",
  });
  assert.equal(result.familyType, "DOCDB_SIMPLE");
  assert.equal(result.familyIdReported, true);
  assert.equal(result.familyVerified, false);
  assert.equal(result.requiresFamilyLookup, false);
});

test("preserves an explicitly declared INPADOC extended family type", () => {
  const result = classifyPatentIdentity({
    patent_family_id: "123456789",
    patent_family_source: "Patent registry",
    patent_family_type: "INPADOC_EXTENDED",
  });
  assert.equal(result.familyType, "INPADOC_EXTENDED");
});

test("does not guess the family type for an untyped source-reported ID", () => {
  const result = classifyPatentIdentity({
    patent_family_id: "123456789",
    patent_family_source: "Unknown registry",
  });
  assert.equal(result.familyType, "source_reported_unspecified");
  assert.equal(result.requiresFamilyLookup, true);
});

test("groups exact identifiers for deduplication and labels groups as non-family", () => {
  const groups = groupPatentRecordsByExactIdentity([
    { patent_publication_number: "US20240123456A1", title: "Record A" },
    { patent_publication_number: "US 2024 0123456 A1", title: "Record B" },
    { patent_application_number: "EP1234567", title: "Record C" },
    { title: "No identifiers" },
  ]);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].records.length, 2);
  assert.equal(groups[0].familyVerified, false);
  assert.equal(groups[0].groupingMeaning, "exact_identifier_match_only");
});

test("readiness summary counts missing family lookups transparently", () => {
  const summary = summarizePatentFamilyReadiness([
    { patent_publication_number: "US20240123456A1" },
    { patent_family_id: "DOCDB-12345" },
    {},
  ]);
  assert.equal(summary.totalRecords, 3);
  assert.equal(summary.withSourceReportedFamilyId, 1);
  // An ID without a declared/recognized family type still needs authoritative classification.
  assert.equal(summary.requiringFamilyLookup, 3);
  assert.match(summary.caveat, /authoritative family identifier/);
});

test("does not merge equal bare publication numbers from different jurisdictions", () => {
  const groups = groupPatentRecordsByExactIdentity([
    { patent_publication_number: "1234567", publication_country: "EP" },
    { patent_publication_number: "1234567", publication_country: "WO" },
  ]);
  assert.equal(groups.length, 2);
  assert.notEqual(groups[0].identityKey, groups[1].identityKey);
});

test("groups equal publication numbers only within the same jurisdiction", () => {
  const groups = groupPatentRecordsByExactIdentity([
    { patent_publication_number: "1234567", publication_country: "EP" },
    { patent_publication_number: "1234567", publication_country: "EP" },
  ]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].records.length, 2);
});

test("does not merge bare application numbers across jurisdictions", () => {
  const groups = groupPatentRecordsByExactIdentity([
    { patent_application_number: "23123456", application_country: "EP" },
    { patent_application_number: "23123456", application_country: "WO" },
  ]);
  assert.equal(groups.length, 2);
  assert.notEqual(groups[0].identityKey, groups[1].identityKey);
});

test("does not merge bare grant numbers across jurisdictions", () => {
  const groups = groupPatentRecordsByExactIdentity([
    { patent_number: "1234567", patent_country: "US" },
    { patent_number: "1234567", patent_country: "EP" },
  ]);
  assert.equal(groups.length, 2);
  assert.notEqual(groups[0].identityKey, groups[1].identityKey);
});

test("does not group jurisdiction-free bare application or grant numbers", () => {
  const groups = groupPatentRecordsByExactIdentity([
    { patent_application_number: "23123456" },
    { patent_number: "1234567" },
  ]);
  assert.equal(groups.length, 0);
});

test("does not infer cross-office family membership from matching titles or applicants", () => {
  const groups = groupPatentRecordsByExactIdentity([
    {
      patent_application_number: "18/123456",
      application_country: "US",
      title: "Cord blood cryopreservation system",
      patent_applicant: "Example Biotech",
    },
    {
      patent_application_number: "EP23123456",
      application_country: "EP",
      title: "Cord blood cryopreservation system",
      patent_applicant: "Example Biotech",
    },
  ]);
  assert.equal(groups.length, 2);
  assert.equal(groups.every(group => group.familyVerified === false), true);
  assert.equal(groups.every(group => group.requiresFamilyLookup === true), true);
});

test("does not treat an EPO simple-family identifier as an automatic USPTO family match", () => {
  const records = [
    {
      patent_publication_number: "EP1234567A1",
      publication_country: "EP",
      patent_family_id: "037717388",
      patent_family_source: "EPO OPS",
    },
    {
      patent_application_number: "18/123456",
      application_country: "US",
      title: "Related-looking invention",
    },
  ];
  const groups = groupPatentRecordsByExactIdentity(records);
  assert.equal(groups.length, 2);
  assert.equal(groups.every(group => group.familyVerified === false), true);
  assert.equal(groups.every(group => group.groupingMeaning === "exact_identifier_match_only"), true);
});
