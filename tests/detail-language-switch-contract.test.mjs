import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("company and product detail pages expose a language switch for the same record", () => {
  const company = read("../app/[lang]/companies/[slug]/page.tsx");
  const product = read("../app/[lang]/products/[slug]/page.tsx");

  assert.match(company, /\$\{fa\?"en":"fa"\}\/companies\/\$\{encodeURIComponent\(slug\)\}/);
  assert.match(product, /\$\{fa\?"en":"fa"\}\/products\/\$\{encodeURIComponent\(slug\)\}/);
  assert.match(company, /fa\?"English":"فارسی"/);
  assert.match(product, /fa\?"English":"فارسی"/);
});

test("trial detail keeps its existing language switch", () => {
  const trial = read("../app/[lang]/trial-intelligence/[nctId]/page.tsx");
  assert.match(trial, /\$\{fa \? "en" : "fa"\}\/trial-intelligence\/\$\{trial\.external_id\.toUpperCase\(\)\}/);
});
