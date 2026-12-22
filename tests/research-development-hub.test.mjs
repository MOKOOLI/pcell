import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/[lang]/research-development/page.tsx", import.meta.url), "utf8");
const navigation = readFileSync(new URL("../components/SiteNav.tsx", import.meta.url), "utf8");
const home = readFileSync(new URL("../app/[lang]/page.tsx", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");

test("research development hub is bilingual and independent of the database", () => {
  assert.match(page, /Research Development & Validation Hub/);
  assert.match(page, /هاب توسعه و اعتبارسنجی پژوهش/);
  assert.doesNotMatch(page, /@\/lib\/db|DATABASE_URL|\bneon\s*\(/);
});

test("research hub covers the full research lifecycle and CGT validation", () => {
  for (const phrase of ["Define the question", "Map the evidence", "Design the method", "Validate the system", "Plan translation", "Report and reproduce", "Identity & purity", "Potency & function", "Stability & chain of identity"]) {
    assert.ok(page.includes(phrase), `Missing research hub section: ${phrase}`);
  }
});

test("research hub is discoverable from navigation, homepage and sitemap", () => {
  assert.match(navigation, /\["research-development",/);
  assert.match(home, /href:"research-development"/);
  assert.match(home, /"research-development"/);
  assert.match(sitemap, /"\/research-development"/);
});


test("research hub social metadata follows the selected language", () => {
  assert.match(page, /twitter: \{ card: "summary_large_image", title: fa \?/);
});
