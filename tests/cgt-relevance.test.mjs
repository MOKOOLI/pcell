import test from "node:test";
import assert from "node:assert/strict";
import { isCgtRelevantText, isCgtRelevantProfile, isCgtRelevantEvent, isCgtRelevantLiteratureWork } from "../lib/cgt-relevance.mjs";

test("accepts core cell and gene therapy modalities", () => {
  for (const value of [
    "CAR-T clinical development", "TCR-T engineered cells", "TIL therapy", "cell-based therapy", "HSC transplant",
    "NK cell therapy", "NKT cell therapy", "MSC therapy", "HSCT", "HSPC transplant", "stem cell transplantation", "bone marrow transplant", "gamma-delta T cell therapy", "TIL therapy", "iPSC-derived cell therapy",
    "AAV vector gene therapy", "lentiviral vector", "CRISPR genome editing",
    "base editing", "gene replacement therapy",
    "سلول‌درمانی CAR-T", "ژن‌درمانی ویرایش ژن",
  ]) assert.equal(isCgtRelevantText(value), true, value);
});

test("normalizes explicit taxonomy tags but excludes adjacent non-therapy tags", () => {
  for (const tag of ["tech:car-t", "tech:gene-therapy", "tech:aav-vector", "tech:cell-manufacturing", "tech:dendritic-cell", "tech:hsc", "tech:nk", "tech:til", "tech:msc", "tech:nkt"]) {
    assert.equal(isCgtRelevantText(tag), true, tag);
  }
  for (const tag of ["tech:organoid", "tech:stem-cell", "tech:exosome---ev"]) {
    assert.equal(isCgtRelevantText(tag), false, tag);
  }
});

test("rejects cell-free extracellular-vesicle products outside the cell/gene therapy scope", () => {
  for (const value of ["Exosome therapy for solid tumors", "Extracellular vesicle treatment", "EV-based regenerative medicine", "TILs were analyzed by flow cytometry", "MSCs were used as a morphology control", "NKT cells were profiled in vitro"]) {
    assert.equal(isCgtRelevantText(value), false, value);
  }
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
