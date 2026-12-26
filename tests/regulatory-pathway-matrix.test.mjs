import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const component = readFileSync(new URL("../components/RegulatoryPathwayMatrix.tsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/[lang]/regulatory/page.tsx", import.meta.url), "utf8");

test("global regulatory matrix covers nine jurisdictions and four distinct regulatory gates", () => {
  for (const id of ["eu", "uk", "us", "canada", "japan", "australia", "singapore", "china", "iran"]) {
    assert.match(component, new RegExp('id: "' + id + '"'));
  }
  for (const concept of ["trialFa", "gmpFa", "marketFa", "caveatFa"]) {
    assert.match(component, new RegExp(concept));
  }
  assert.match(component, /ClinicalTrials\.gov|CTIS/);
  assert.match(component, /GMP/);
  assert.match(component, /marketing authorisation/i);
  assert.match(component, /fda\.gov/);
  assert.match(component, /hsa\.gov\.sg/);
  assert.match(component, /nmpa\.gov\.cn|english\.nmpa\.gov\.cn/);
  assert.match(component, /www\.fda\.gov\.ir/);
});

test("regulatory matrix is integrated into the bilingual regulatory page", () => {
  assert.match(page, /import RegulatoryPathwayMatrix from "@\/components\/RegulatoryPathwayMatrix"/);
  assert.match(page, /<RegulatoryPathwayMatrix lang=\{lang\} \/>/);
});
