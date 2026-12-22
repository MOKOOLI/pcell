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
  for (const route of ["/research-development", "/companies", "/products", "/events", "/scientists", "/investors", "/literature", "/pipeline"]) {
    assert.ok(sitemap.includes(route), route);
  }
  assert.ok(sitemap.includes("fa: `${base}/fa${route}`"));
  assert.ok(sitemap.includes("en: `${base}/en${route}`"));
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
