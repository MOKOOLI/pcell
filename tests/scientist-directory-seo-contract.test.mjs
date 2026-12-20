import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../app/[lang]/scientists/page.tsx", import.meta.url), "utf8");

test("scientist directory metadata does not trigger a database read", () => {
  const metadataStart = source.indexOf("export async function generateMetadata");
  const pageStart = source.indexOf("export default async function Scientists");
  const metadata = source.slice(metadataStart, pageStart);
  assert.doesNotMatch(metadata, /getProfiles\(|loadProfiles\(/);
});

test("scientist profiles are request-memoized for metadata and page rendering", () => {
  assert.match(source, /import\s*\{\s*cache\s*\}\s*from\s*["']react["']/);
  assert.match(source, /const\s+loadProfiles\s*=\s*cache\(async\s*\(\)\s*=>\s*getProfiles\(\)\)/);
  assert.match(source, /const profiles=await loadProfiles\(\)/);
});
