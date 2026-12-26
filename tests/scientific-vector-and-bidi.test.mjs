import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const insights = read("../app/[lang]/insights/page.tsx");
const styles = read("../app/globals.css");
const regulatory = read("../app/[lang]/regulatory/page.tsx");
const vector = read("../components/science/PotencyAssuranceVector.tsx");

test("latest findings isolate English titles and abstracts as left-to-right in Persian pages", () => {
  assert.match(insights, /<h3 dir="auto">/);
  assert.match(insights, /<p dir="auto">\{item\.summary/);
  assert.match(styles, /\.intel-wrap\[dir="rtl"\].*\[dir="ltr"\]/s);
  assert.match(styles, /direction:ltr;\s*text-align:left;\s*unicode-bidi:isolate/);
});

test("FDA potency assurance guide includes an accessible responsive scientific vector", () => {
  assert.match(regulatory, /PotencyAssuranceVector lang=\{fa \? "fa" : "en"\}/);
  assert.match(vector, /role="img"/);
  assert.match(vector, /aria-labelledby=/);
  assert.match(vector, /PRODUCT POTENCY/);\n  for (const label of ["PROCESS DESIGN", "PROCESS CONTROLS", "MATERIAL CONTROLS", "IN-PROCESS TESTING", "LOT-RELEASE ASSAYS"]) {\n    assert.ok(vector.includes(label), `Missing labelled potency layer: ${label}`);\n  }\n  assert.match(vector, /طراحی فرایند/);
  assert.match(styles, /\.potency-vector-figure/);
  assert.match(styles, /\.science-vector/);
});
