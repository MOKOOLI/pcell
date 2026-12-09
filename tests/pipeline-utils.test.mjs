import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeTrialStatus,
  isActiveTrialStatus,
  isRecruitingTrialStatus,
  normalizeSearchValue,
  matchesTrialFilters,
  getTrialStatuses,
  getTrialCompleteness,
  getTrialCompletenessPercent,
  summarizeTrials,
  groupInterventions,
} from "../lib/pipeline-utils.mjs";

test("normalizes whitespace and hyphenated registry statuses", () => {
  assert.equal(normalizeTrialStatus(" active-not recruiting "), "ACTIVE_NOT_RECRUITING");
});

test("returns an empty normalized status for non-string values", () => {
  assert.equal(normalizeTrialStatus(null), "");
  assert.equal(normalizeTrialStatus(12), "");
});

test("counts all three registry statuses as active", () => {
  for (const status of ["RECRUITING", "ACTIVE_NOT_RECRUITING", "ENROLLING_BY_INVITATION"]) {
    assert.equal(isActiveTrialStatus(status), true);
  }
});

test("does not count not-yet-recruiting studies as active", () => {
  assert.equal(isActiveTrialStatus("NOT_YET_RECRUITING"), false);
});

test("does not count completed studies as active", () => {
  assert.equal(isActiveTrialStatus("COMPLETED"), false);
});

test("identifies recruiting and invitation-only studies", () => {
  assert.equal(isRecruitingTrialStatus("RECRUITING"), true);
  assert.equal(isRecruitingTrialStatus("ENROLLING_BY_INVITATION"), true);
});

test("does not classify active-not-recruiting as currently recruiting", () => {
  assert.equal(isRecruitingTrialStatus("ACTIVE_NOT_RECRUITING"), false);
});

test("normalizes search values without changing non-string content semantics", () => {
  assert.equal(normalizeSearchValue("  CAR-T  "), "car-t");
  assert.equal(normalizeSearchValue(null), "");
});

test("searches the trial title case-insensitively", () => {
  assert.equal(matchesTrialFilters({ title_en: "Autologous CAR T Study" }, { query: "car t" }), true);
});

test("searches condition and intervention registry fields", () => {
  const trial = { conditions: ["B-cell lymphoma"], interventions: ["CD19 CAR-T"] };
  assert.equal(matchesTrialFilters(trial, { query: "lymphoma" }), true);
  assert.equal(matchesTrialFilters(trial, { query: "cd19" }), true);
});

test("searches country metadata", () => {
  assert.equal(matchesTrialFilters({ countries: ["Germany", "Iran"] }, { query: "iran" }), true);
});

test("trims and lowercases a user search query", () => {
  assert.equal(matchesTrialFilters({ title_en: "NK cell therapy" }, { query: "  NK CELL " }), true);
});

test("applies an exact normalized status filter", () => {
  assert.equal(matchesTrialFilters({ trial_status: "recruiting" }, { status: "RECRUITING" }), true);
});

test("rejects a status that does not match the selected filter", () => {
  assert.equal(matchesTrialFilters({ trial_status: "COMPLETED" }, { status: "RECRUITING" }), false);
});

test("treats the all-status filter as unfiltered", () => {
  assert.equal(matchesTrialFilters({ trial_status: "COMPLETED" }, { status: "all" }), true);
});

test("an empty search query matches a valid trial record", () => {
  assert.equal(matchesTrialFilters({ title_en: "T cell study" }, { query: " " }), true);
});

test("returns unique sorted normalized statuses", () => {
  assert.deepEqual(getTrialStatuses([
    { trial_status: "recruiting" },
    { trial_status: "COMPLETED" },
    { trial_status: "RECRUITING" },
    { trial_status: null },
  ]), ["COMPLETED", "RECRUITING"]);
});

test("summarizes an empty trial collection safely", () => {
  assert.deepEqual(summarizeTrials([]), {
    total: 0, active: 0, recruiting: 0, withResults: 0, phaseCount: 0, statusCounts: {},
  });
});

test("summarizes active records, posted results, phases, and status counts", () => {
  const summary = summarizeTrials([
    { trial_status: "RECRUITING", trial_phase: "Phase 1", results_available: true },
    { trial_status: "ACTIVE_NOT_RECRUITING", trial_phase: "Phase 1", results_available: false },
    { trial_status: "COMPLETED", trial_phase: "Phase 2", results_available: true },
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.active, 2);
  assert.equal(summary.recruiting, 1);
  assert.equal(summary.withResults, 2);
  assert.equal(summary.phaseCount, 2);
  assert.equal(summary.statusCounts.RECRUITING, 1);
});

test("counts missing trial fields without inventing values", () => {
  assert.deepEqual(getTrialCompleteness({}), { reported: 0, total: 10 });
});

test("treats zero enrollment and false results flag as reported values", () => {
  const result = getTrialCompleteness({ enrollment_count: 0, results_available: false });
  assert.equal(result.reported, 2);
});

test("calculates a rounded completeness percentage", () => {
  assert.equal(getTrialCompletenessPercent({ trial_status: "RECRUITING" }), 10);
});

test("groups intervention labels case-insensitively while preserving the first label", () => {
  const groups = groupInterventions([
    { id: 1, interventions: ["CD19 CAR-T"] },
    { id: 2, interventions: ["cd19 car-t"] },
  ]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].name, "CD19 CAR-T");
  assert.equal(groups[0].records.length, 2);
});

test("does not count the same trial twice for a repeated intervention label", () => {
  const groups = groupInterventions([
    { id: 7, interventions: ["NK cells", " nk cells "] },
  ]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].records.length, 1);
});

test("sorts intervention groups by frequency and then alphabetically", () => {
  const groups = groupInterventions([
    { id: 1, interventions: ["Zeta cells", "Alpha cells"] },
    { id: 2, interventions: ["Alpha cells"] },
  ]);
  assert.deepEqual(groups.map((group) => group.name), ["Alpha cells", "Zeta cells"]);
});

test("summarizes completeness across an empty set without division errors", async () => {
  const { summarizeTrialCompleteness } = await import("../lib/pipeline-utils.mjs");
  assert.deepEqual(summarizeTrialCompleteness([]), {
    averagePercent: 0, recordsWithAllFields: 0, records: 0,
  });
});

test("averages record completeness and counts fully populated records", async () => {
  const { summarizeTrialCompleteness } = await import("../lib/pipeline-utils.mjs");
  const result = summarizeTrialCompleteness([
    {
      trial_phase: "Phase 1", trial_status: "RECRUITING", study_type: "INTERVENTIONAL",
      enrollment_count: 12, start_date: "2025-01-01", completion_date: "2026-01-01",
      conditions: ["Cancer"], interventions: ["CAR-T"], countries: ["Germany"],
      results_available: true,
    },
    { trial_status: "COMPLETED" },
  ]);
  assert.equal(result.records, 2);
  assert.equal(result.recordsWithAllFields, 1);
  assert.equal(result.averagePercent, 55);
});

test("does not mistake explicit false and zero values for missing metadata", async () => {
  const { summarizeTrialCompleteness } = await import("../lib/pipeline-utils.mjs");
  const result = summarizeTrialCompleteness([{ enrollment_count: 0, results_available: false }]);
  assert.equal(result.averagePercent, 20);
  assert.equal(result.recordsWithAllFields, 0);
});
