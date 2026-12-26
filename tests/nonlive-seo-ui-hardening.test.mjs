import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sitemap = read("../app/sitemap.ts");
const companies = read("../app/[lang]/companies/page.tsx");
const companyDetail = read("../app/[lang]/companies/[slug]/page.tsx");
const productDetail = read("../app/[lang]/products/[slug]/page.tsx");

test("sitemap generation does not depend on Neon or request-time external data", () => {
  for (const forbidden of ["@neondatabase", "DATABASE_URL", "scientist-seo", "getCompanyProfiles", "getRegulatoryProducts"]) {
    assert.equal(sitemap.includes(forbidden), false, forbidden);
  }
  assert.ok(sitemap.includes("export default function sitemap()"));
});

test("sitemap retains bilingual public workspace routes and excludes private endpoints", () => {
  for (const route of ["/research-development", "/companies", "/products", "/events", "/scientists", "/literature", "/pipeline", "/regulatory", "/insights", "/partners"]) {
    assert.ok(sitemap.includes(route), route);
  }
  assert.ok(sitemap.includes("fa: `${base}/fa${route}`"));
  assert.ok(sitemap.includes("en: `${base}/en${route}`"));
  assert.equal(sitemap.includes('"/investors"'), false);
  assert.equal(sitemap.includes("/newsletter/confirm"), false);
  assert.equal(sitemap.includes("/newsletter/unsubscribe"), false);
  assert.equal(sitemap.includes("/admin/"), false);
});

test("company directory has localized canonical and social metadata", () => {
  assert.ok(companies.includes("export async function generateMetadata"));
  assert.ok(companies.includes("canonical"));
  assert.ok(companies.includes("https://gcelltherapy.ir"));
  assert.ok(companies.includes("twitter"));
});

test("company and product detail metadata is localized and avoids additional database reads", () => {
  for (const source of [companyDetail, productDetail]) {
    assert.ok(source.includes("export async function generateMetadata"));
    assert.ok(source.includes("decodeURIComponent(slug)"));
    assert.ok(source.includes("alternates"));
    assert.ok(source.includes("openGraph"));
    assert.ok(source.includes("twitter"));
  }
  const companyMeta = companyDetail.slice(companyDetail.indexOf("export async function generateMetadata"), companyDetail.indexOf("export default"));
  const productMeta = productDetail.slice(productDetail.indexOf("export async function generateMetadata"), productDetail.indexOf("export default"));
  for (const meta of [companyMeta, productMeta]) {
    assert.equal(meta.includes("getCompanyProfiles"), false);
    assert.equal(meta.includes("getRegulatoryProducts"), false);
    assert.equal(meta.includes("neon("), false);
  }
});

const publicMetadataPages = [
  "../app/[lang]/alerts/page.tsx",
  "../app/[lang]/briefing/page.tsx",
  "../app/[lang]/collaborations/page.tsx",
  "../app/[lang]/delivery/page.tsx",
  "../app/[lang]/evidence/page.tsx",
  "../app/[lang]/funding/page.tsx",
  "../app/[lang]/iran/page.tsx",
  "../app/[lang]/literature/page.tsx",
  "../app/[lang]/pipeline/page.tsx",
  "../app/[lang]/radar/page.tsx",
  "../app/[lang]/registries/page.tsx",
  "../app/[lang]/sources/page.tsx",
  "../app/[lang]/sponsorship/page.tsx",
  "../app/[lang]/newsletter/page.tsx",
  "../app/[lang]/insights/page.tsx",
  "../app/[lang]/partners/page.tsx",
  "../app/[lang]/regulatory/page.tsx",
].map(read);

const privateMetadataPages = [
  "../app/[lang]/auth/page.tsx",
  "../app/[lang]/connect/page.tsx",
  "../app/[lang]/connect/collaborations/page.tsx",
  "../app/[lang]/connect/messages/page.tsx",
  "../app/[lang]/connect/notifications/page.tsx",
  "../app/[lang]/connect/profile/page.tsx",
  "../app/[lang]/newsletter/confirm/page.tsx",
  "../app/[lang]/newsletter/unsubscribe/page.tsx",
].map(read);

test("public intelligence and newsletter pages expose localized SEO metadata", () => {
  for (const source of publicMetadataPages) {
    assert.ok(source.includes("generateMetadata"), "missing generateMetadata");
    assert.ok(source.includes("localizedPageMetadata") || source.includes("alternates"), "missing localized metadata");
  }
});

test("member and subscription action pages are explicitly noindex", () => {
  for (const source of privateMetadataPages) {
    assert.ok(source.includes("generateMetadata"), "missing generateMetadata");
    assert.match(source, /index\s*:\s*false/, "missing noindex");
    assert.match(source, /follow\s*:\s*false/, "missing nofollow");
  }
});

const editorialMetadataPages = [
  "../app/[lang]/editorial/page.tsx",
  "../app/[lang]/editorial/events/page.tsx",
  "../app/[lang]/editorial/events/[eventId]/agenda/page.tsx",
  "../app/[lang]/editorial/newsletter/page.tsx",
  "../app/[lang]/editorial/opportunities/page.tsx",
  "../app/[lang]/editorial/scientific-qa/page.tsx",
  "../app/[lang]/editorial/scientists/page.tsx",
].map(read);

test("editorial and moderation routes are explicitly noindex", () => {
  for (const source of editorialMetadataPages) {
    assert.ok(source.includes("generateMetadata"), "missing generateMetadata");
    assert.match(source, /index\s*:\s*false/, "missing noindex");
    assert.match(source, /follow\s*:\s*false/, "missing nofollow");
  }
});
