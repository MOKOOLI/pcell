import test from "node:test";
import assert from "node:assert/strict";
import {
  isCgtRelevantEvent,
  isCgtRelevantLiteratureWork,
  isCgtRelevantText,
} from "../lib/cgt-relevance.mjs";

test("keeps direct cell and gene therapy modalities in scope", () => {
  assert.equal(isCgtRelevantText("CD19 CAR-T cell therapy in relapsed lymphoma"), true);
  assert.equal(isCgtRelevantText("AAV vector-mediated gene replacement therapy"), true);
  assert.equal(isCgtRelevantText("In vivo gene replacement therapy for inherited disease"), true);
  assert.equal(isCgtRelevantText("CRISPR-edited autologous CD34+ cells for sickle cell disease"), true);
});

test("does not treat generic platform biology as a therapy signal by itself", () => {
  assert.equal(isCgtRelevantText("Single-cell atlas of induced pluripotent stem cells"), false);
  assert.equal(isCgtRelevantText("CRISPR-Cas9 screen identifies regulators in HEK293 cells"), false);
  assert.equal(isCgtRelevantText("Mesenchymal stromal cells regulate inflammatory signaling in vitro"), false);
  assert.equal(isCgtRelevantText("A gene-transfer assay in cultured cells maps enhancer activity"), false);
});

test("retains explicit modality tags as direct CGT evidence", () => {
  assert.equal(isCgtRelevantEvent({ title: "MSC immunomodulation study", tags: ["tech:msc"] }), true);
  assert.equal(isCgtRelevantEvent({ title: "iPSC differentiation atlas", tags: ["tech:ipsc"] }), true);
});

test("uses structured clinical conditions and interventions when assessing trial relevance", () => {
  assert.equal(isCgtRelevantEvent({
    title: "Autologous cell product in a clinical study",
    conditions: ["Sickle cell disease"],
    interventions: ["CRISPR-edited CD34+ cells"],
  }), true);
  assert.equal(isCgtRelevantEvent({
    title: "A generic oncology observational study",
    conditions: ["Lung cancer"],
    interventions: ["Standard chemotherapy"],
  }), false);
});

test("literature classification requires direct therapy evidence or an explicit modality", () => {
  assert.equal(isCgtRelevantLiteratureWork({ title: "CAR-T therapy for B-cell malignancies" }), true);
  assert.equal(isCgtRelevantLiteratureWork({ title: "CRISPR screening in a cancer cell line" }), false);
});
