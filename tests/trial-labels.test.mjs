import test from "node:test";
import assert from "node:assert/strict";
import { formatTrialPhase, formatTrialStatus } from "../lib/trial-labels.mjs";

test("localizes common trial phases in Persian and English", () => {
  assert.equal(formatTrialPhase("EARLY_PHASE1", true), "مرحله آغازین ۱");
  assert.equal(formatTrialPhase("PHASE2_PHASE3", false), "Phase 2/3");
  assert.equal(formatTrialPhase("PHASE3", true), "فاز ۳");
  assert.equal(formatTrialPhase("PHASE1, PHASE2", true), "فاز ۱، فاز ۲");
  assert.equal(formatTrialPhase("PHASE1/PHASE2", false), "Phase 1/2");
});

test("localizes common registry statuses", () => {
  assert.equal(formatTrialStatus("ACTIVE_NOT_RECRUITING", true), "فعال، بدون جذب شرکت‌کننده");
  assert.equal(formatTrialStatus("NOT_YET_RECRUITING", false), "Not yet recruiting");
  assert.equal(formatTrialStatus("COMPLETED", true), "تکمیل‌شده");
});

test("localizes study types and safely handles missing values", () => {
  assert.equal(formatTrialStatus("INTERVENTIONAL", true), "مداخله‌ای");
  assert.equal(formatTrialStatus(null, true), "نامشخص");
  assert.equal(formatTrialPhase("", false), "Not specified");
});

test("keeps unknown values readable instead of exposing underscore enums", () => {
  assert.equal(formatTrialStatus("CUSTOM_REVIEW_STATE", false), "CUSTOM REVIEW STATE");
});
