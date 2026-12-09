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
