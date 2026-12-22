import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sitemap = read("../app/sitemap.ts");
const companies = read("../app/[lang]/companies/page.tsx");
const companyDetail = read("../app/[lang]/companies/[slug]/page.tsx");
const productDetail = read("../app/[lang]/products/[slug]/page.tsx");
test("sitemap generation does not depend on Neon or request-time external data", () => {
 assert.doesNotMatch(sitemap, /@neondatabase|@\\/lib\\/intelligence|scientist-seo|getCompanyProfiles|getRegulatoryProducts|DATABASE_URL/);
 assert.match(sitemap, /export default function sitemap\\(\\)/);
});
test("sitemap retains bilingual public workspace routes and excludes private endpoints", () => {
 for (const route of ["/research-development", "/companies", "/products", "/events", "/scientists", "/investors", "/literature", "/pipeline"]) assert.ok(sitemap.includes(route), route);
 assert.match(sitemap, /fa: `\\$\\{base\\}\\/fa\\$\\{route\\}`/); assert.match(sitemap, /en: `\\$\\{base\\}\\/en\\$\\{route\\}`/);
 assert.doesNotMatch(sitemap, /newsletter\\/(confirm|unsubscribe)|\\/admin\\//);
});
test("company directory has localized canonical and social metadata", () => { assert.match(companies, /export async function generateMetadata/); assert.match(companies, /canonical/); assert.match(companies, /https:\\/\\/gcelltherapy\\.ir/); assert.match(companies, /twitter/); });
test("company and product detail routes have unique localized metadata without extra database reads", () => {
 for (const source of [companyDetail, productDetail]) { assert.match(source, /export async function generateMetadata/); assert.match(source, /decodeURIComponent\\(slug\\)/); assert.match(source, /alternates/); assert.match(source, /openGraph/); assert.match(source, /twitter/); }
 assert.doesNotMatch(companyDetail.slice(companyDetail.indexOf("export async function generateMetadata"), companyDetail.indexOf("export default")), /getCompanyProfiles|getRegulatoryProducts|neon\\(/);
 assert.doesNotMatch(productDetail.slice(productDetail.indexOf("export async function generateMetadata"), productDetail.indexOf("export default")), /getRegulatoryProducts|neon\\(/);
});
