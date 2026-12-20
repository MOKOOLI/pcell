import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/[lang]/companies/[slug]/page.tsx", import.meta.url), "utf8");

test("company detail metadata uses the same Unicode-aware slug normalization as the page", () => {
  const metadata = page.slice(page.indexOf("export async function generateMetadata"), page.indexOf("export default async function CompanyDetail"));
  const detail = page.slice(page.indexOf("export default async function CompanyDetail"));
  assert.match(metadata, /\\p\{L\}\\p\{N\}/);
  assert.match(detail, /\\p\{L\}\\p\{N\}/);
  assert.doesNotMatch(metadata, /\[\^a-z0-9\]/);
  assert.match(metadata, /encodeURIComponent\(slug\)/);
  assert.match(detail, /encodeURIComponent\(slug\)/);
  assert.match(metadata, /canonical:`\/\$\{lang\}\/companies\/\$\{encodeURIComponent\(slug\)\}`/);
});
