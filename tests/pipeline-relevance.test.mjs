import test from "node:test";
import assert from "node:assert/strict";
import { classifyPipelineRelevance } from "../lib/pipeline-relevance.mjs";

test("prioritizes direct CAR-T evidence when HSCT is also mentioned", () => {
  assert.equal(classifyPipelineRelevance({
    title_en: "CAR-T cell therapy after HSCT",
    summary_en: "Study of patients receiving CAR-T following transplant",
  }), "direct");
});

test("recognizes gene therapy from intervention and technology-tag fields", () => {
  assert.equal(classifyPipelineRelevance({
    title_en: "Treatment for inherited disease",
    summary_en: null,
    interventions: ["AAV vector gene therapy"],
  }), "direct");
  assert.equal(classifyPipelineRelevance({
    title_en: "Genome editing study",
    summary_en: null,
    tags: ["tech:gene-therapy"],
  }), "direct");
});

test("classifies transplant-only studies as associated", () => {
  assert.equal(classifyPipelineRelevance({
    title_en: "Allogeneic hematopoietic stem cell transplant",
    summary_en: "HSCT outcomes",
  }), "associated");
});

test("keeps unrelated supportive-care studies peripheral", () => {
  assert.equal(classifyPipelineRelevance({
    title_en: "Dietary fiber and quality of life after cancer treatment",
    summary_en: "Supportive nutrition intervention",
    conditions: ["Acute myeloid leukemia"],
  }), "peripheral");
});

test("handles missing or malformed records safely", () => {
  assert.equal(classifyPipelineRelevance(null), "peripheral");
  assert.equal(classifyPipelineRelevance({ title_en: "", tags: null }), "peripheral");
});
