import test from "node:test";
import assert from "node:assert/strict";
import { isCgtRelevantText, isCgtRelevantProfile, isCgtRelevantEvent, isCgtRelevantLiteratureWork } from "../lib/cgt-relevance.mjs";

test("accepts core cell and gene therapy modalities", () => {
  for (const value of [
    "CAR-T clinical development", "TCR-T engineered cells", "TIL therapy", "cell-based therapy", "HSC transplant",
    "NK cell therapy", "NKT cells", "MSC therapy", "HSCT", "HSPC transplant", "gamma-delta T cells", "TIL", "iPSC-derived cell therapy",
    "AAV vector gene therapy", "lentiviral vector", "CRISPR genome editing",
    "base editing", "gene replacement therapy", "exosome therapy",
    "سلول‌درمانی CAR-T", "ژن‌درمانی ویرایش ژن",
  ]) assert.equal(isCgtRelevantText(value), true, value);
});

test("rejects generic biotechnology and unrelated cell mentions", () => {
  for (const value of [
    "General biotechnology conference", "cell biology textbook",
    "cell phone network", "protein engineering", "general oncology",
    "unrelated university research strategy", "organoid biology",
  ]) assert.equal(isCgtRelevantText(value), false, value);
});

test("qualifies scientist profiles only from explicit CGT expertise or biography", () => {
  assert.equal(isCgtRelevantProfile({ headline: "Professor of CAR-T immunotherapy" }), true);
  assert.equal(isCgtRelevantProfile({ bio: "Researcher in general molecular biology" }), false);
  assert.equal(isCgtRelevantProfile({ expertise: ["AAV gene therapy", "vector development"] }), true);
});

test("qualifies community events from explicit CGT content or modality", () => {
  assert.equal(isCgtRelevantEvent({ title: "CAR-T clinical workshop" }), true);
  assert.equal(isCgtRelevantEvent({ modalities: ["Gene therapy"] }), true);
  assert.equal(isCgtRelevantEvent({ title: "General biotech networking" }), false);
});

test("qualifies literature by title or abstract, not publisher metadata", () => {
  assert.equal(isCgtRelevantLiteratureWork({ title: "AAV gene therapy for inherited disease" }), true);
  assert.equal(isCgtRelevantLiteratureWork({ title: "A general cancer review", abstract: "CAR-T cell therapy results" }), true);
  assert.equal(isCgtRelevantLiteratureWork({ title: "General cell biology" }), false);
});
