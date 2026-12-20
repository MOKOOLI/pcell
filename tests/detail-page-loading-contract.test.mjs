import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const product = read("../app/[lang]/products/[slug]/page.tsx");
const company = read("../app/[lang]/companies/[slug]/page.tsx");

test("Persian and other Unicode product slugs are normalized before matching", () => {
  assert.match(product, /productSlug\(p\.title_en\)\s*===\s*encodeURIComponent\(slug\)/);
  const detail = product.slice(product.indexOf("export default async function ProductDetail"));
  assert.match(detail, /productSlug\(p\.title_en\)\s*===\s*encodeURIComponent\(slug\)/);
  assert.match(product, /canonical:`\/\$\{lang\}\/products\/\$\{encodeURIComponent\(slug\)\}`/);
});

test("product records are request-memoized between metadata and page rendering", () => {
  assert.match(product, /import\s*\{\s*cache\s*\}\s*from\s*["']react["']/);
  assert.match(product, /const\s+loadProducts\s*=\s*cache\(async\s*\(\)\s*=>\s*getRegulatoryProducts\(\)\)/);
  assert.equal((product.match(/await loadProducts\(\)/g) || []).length, 2);
});

test("company profile records are request-memoized between metadata and page rendering", () => {
  assert.match(company, /import\s*\{\s*cache\s*\}\s*from\s*["']react["']/);
  assert.match(company, /const\s+loadCompanyProfiles\s*=\s*cache\(async\s*\(\)\s*=>\s*getCompanyProfiles\(\)\)/);
  assert.equal((company.match(/await loadCompanyProfiles\(\)/g) || []).length, 2);
});
