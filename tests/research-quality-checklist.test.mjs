import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const component = readFileSync(new URL("../components/ResearchQualityChecklist.tsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/[lang]/research-development/page.tsx", import.meta.url), "utf8");

test("research quality gate is interactive, bilingual and browser-local", () => {
  assert.match(component, /"use client"/);
  assert.match(component, /localStorage\.getItem/);
  assert.match(component, /localStorage\.setItem/);
  assert.match(component, /role="progressbar"/);
  assert.match(component, /window\.print\(\)/);
  assert.match(component, /Selections are stored only in this browser/);
  assert.match(component, /انتخاب‌ها فقط در همین مرورگر/);
  assert.equal((component.match(/en: "/g) || []).length, 8);
  assert.equal((component.match(/fa: "/g) || []).length, 8);
});

test("research hub uses the interactive quality gate", () => {
  assert.match(page, /import ResearchQualityChecklist from "@\/components\/ResearchQualityChecklist"/);
  assert.match(page, /<ResearchQualityChecklist fa=\{fa\} \/>/);
});