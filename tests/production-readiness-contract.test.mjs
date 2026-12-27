import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const products = read("../app/[lang]/products/page.tsx");
const intelligence = read("../lib/intelligence.ts");
const atlas = read("../app/[lang]/atlas/page.tsx");
const trials = read("../app/[lang]/trial-intelligence/page.tsx");

test("product registry distinguishes database outage from a verified empty result", () => {
  assert.match(intelligence, /export type RegulatoryProductsFeed = \{ products: ProductRecord\[\]; available: boolean \}/);
  assert.match(intelligence, /getRegulatoryProductsWithStatus\(\): Promise<RegulatoryProductsFeed>/);
  assert.match(intelligence, /available: true/);
  assert.match(intelligence, /available: false/);
  assert.match(products, /const \{products,available\}=await getRegulatoryProductsWithStatus\(\)/);
  assert.match(products, /!available\?/);
  assert.match(products, /available\?products\.length:"—"/);
  assert.match(products, /available\?manufacturers\.size:"—"/);
  assert.match(products, /available\?sources\.size:"—"/);
  assert.match(products, /products\.length===0\?/);
});

test("product registry outage state links to official FDA and EMA references", () => {
  assert.match(products, /https:\/\/www\.fda\.gov\/vaccines-blood-biologics\/cellular-gene-therapy-products/);
  assert.match(products, /https:\/\/www\.ema\.europa\.eu\/en\/human-regulatory-overview\/advanced-therapy-medicinal-products-overview/);
  assert.match(products, /This does not mean that no approved products exist/);
});

test("atlas metadata exposes localized canonical and social preview URLs", () => {
  assert.match(atlas, /canonical = `\/\$\{lang\}\/atlas`/);
  assert.match(atlas, /languages: \{ fa: "\/fa\/atlas", en: "\/en\/atlas" \}/);
  assert.match(atlas, /openGraph:/);
  assert.match(atlas, /twitter:/);
});

test("trial outcome intelligence has dedicated bilingual metadata", () => {
  assert.match(trials, /path: "\/trial-intelligence"/);
  assert.match(trials, /titleFa: "هوشمندی پیامدهای کارآزمایی‌های سلولی و ژنی \| PCELL"/);
  assert.match(trials, /titleEn: "Cell & Gene Therapy Clinical Trial Outcome Intelligence \| PCELL"/);
  assert.match(trials, /descriptionFa:/);
  assert.match(trials, /descriptionEn:/);
});

const globalIntelligence = read("../lib/global-intelligence.ts");
const delivery = read("../app/[lang]/delivery/page.tsx");
const manufacturing = read("../app/[lang]/manufacturing/page.tsx");
const safety = read("../app/[lang]/safety/page.tsx");

test("manufacturing and regulatory signal feeds preserve database availability", () => {
  assert.match(globalIntelligence, /getOpportunitySignalRecordsWithStatus\(eventKey: string\): Promise<OpportunitySignalFeed>/);
  assert.match(globalIntelligence, /available: true/);
  assert.match(globalIntelligence, /available: false/);
  for (const page of [manufacturing, safety]) {
    assert.match(page, /getOpportunitySignalRecordsWithStatus/);
    assert.match(page, /available \? records\.length : "—"/);
    assert.match(page, /!available \?/);
  }
});

test("gene-delivery intelligence uses the public ClinicalTrials.gov fallback", () => {
  assert.match(delivery, /getPipelineStudiesWithStatus/);
  assert.match(delivery, /registryFallback/);
  assert.match(delivery, /!available \?/);
  assert.match(delivery, /available \? nf\.format\(studies\.length\) : "—"/);
});
