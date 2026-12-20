import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");

test("sitemap generation remains independent of Neon and external trial APIs", () => {
  assert.doesNotMatch(sitemap, /@\/lib\/intelligence/);
  assert.doesNotMatch(sitemap, /@\/lib\/trial-intelligence/);
  assert.doesNotMatch(sitemap, /@\/lib\/scientist-seo/);
  assert.doesNotMatch(sitemap, /searchTrialIntelligence|getCompanyProfiles|getRegulatoryProducts|getVerifiedPublicScientistSlugs/);
  assert.match(sitemap, /export default function sitemap\(\)/);
});

test("sitemap exposes bilingual canonical URLs on the production host", () => {
  assert.match(sitemap, /https:\/\/gcelltherapy\.ir/);
  assert.match(sitemap, /fa: `\$\{SITE_URL\}\/fa\$\{route\}`/);
  assert.match(sitemap, /en: `\$\{SITE_URL\}\/en\$\{route\}`/);
});

test("sitemap excludes private and non-indexable application endpoints", () => {
  for (const path of ["/admin", "/api", "/newsletter/confirm", "/newsletter/unsubscribe"]) {
    assert.equal(sitemap.includes(`"${path}"`), false, path);
  }
});
