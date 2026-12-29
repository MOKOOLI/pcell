import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const homepage = read("../app/[lang]/page.tsx");
const layout = read("../app/layout.tsx");

test("homepage brand consistently identifies both cell and gene therapy", () => {
  assert.match(homepage, /GLOBAL CELL & GENE THERAPY INTELLIGENCE/);
  assert.match(homepage, /سلول‌درمانی و ژن‌درمانی/);
  assert.match(homepage, /cell &amp; gene therapy/);
  assert.doesNotMatch(homepage, /GLOBAL CELL THERAPY INTELLIGENCE/);
});

test("root metadata uses the same cell and gene therapy product scope", () => {
  assert.match(layout, /PCELL — Global Cell & Gene Therapy Intelligence/);
  assert.match(layout, /cell and gene therapy research/);
});
