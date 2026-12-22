import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const component = readFileSync(new URL("../components/AssayValidationPlanner.tsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/[lang]/research-development/page.tsx", import.meta.url), "utf8");

test("assay planner covers common cell and gene therapy assay domains", () => {
  for (const term of ["Identity", "Purity", "Viability", "Potency", "Sterility", "Endotoxin", "Mycoplasma", "Genetic / vector attributes", "Product-specific safety"]) assert.ok(component.includes(term), term);
  assert.match(component, /Acceptance criteria and performance/);
  assert.match(component, /حدود پذیرش و عملکرد/);
  assert.match(component, /a\.purposeFa/);
  assert.match(component, /جمعیت سلولی، ترانس‌ژن/);
});

test("assay planner persists only in browser and supports bounded printable drafts", () => {
  assert.match(component, /localStorage\.getItem/);
  assert.match(component, /localStorage\.setItem/);
  assert.match(component, /value\.slice\(0, 4000\)/);
  assert.match(component, /window\.print\(\)/);
  assert.match(component, /no data is sent to a server/);
  assert.match(component, /GMP compliance/);
});

test("research hub includes assay validation planner", () => {
  assert.match(page, /AssayValidationPlanner/);
});
