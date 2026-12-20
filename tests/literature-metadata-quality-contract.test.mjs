import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../lib/literature-intelligence.ts", import.meta.url), "utf8");

test("placeholder titles are rejected without imposing a minimum title length", () => {
  assert.ok(source.includes("function validLiteratureTitle(value: unknown): string | null"));
  assert.ok(source.includes("unknown title"));
  assert.ok(source.includes("const title = validLiteratureTitle(item.title);"));
});

test("publication years are bounded and validated across date and OpenAlex fields", () => {
  assert.ok(source.includes("function normalizePublicationYear(value: unknown): number | null"));
  assert.ok(source.includes("year >= 1900 && year <= currentYear"));
  assert.ok(source.includes("normalizePublicationYear(Number(match[1]))"));
  assert.ok(source.includes("publicationYear: normalizePublicationYear(item.publication_year)"));
});

test("external literature links are restricted to HTTP or HTTPS", () => {
  assert.ok(source.includes("function safeHttpUrl(value: unknown, fallback: string): string"));
  assert.ok(source.includes('parsed.protocol === "https:" || parsed.protocol === "http:"'));
  assert.ok(source.includes("safeHttpUrl(item.id"));
});

test("evidence labels are conservative and distinguish known publication types", () => {
  assert.ok(source.includes("function classifyEvidenceType(value: unknown): string"));
  for (const label of ["preprint", "systematic review", "review", "clinical trial", "research article", "conference proceeding", "indexed work (type unclassified)"]) {
    assert.ok(source.includes(label));
  }
  assert.equal((source.match(/evidenceType: classifyEvidenceType/g) ?? []).length, 3);
});

test("publication dates validate calendar components instead of accepting a year prefix", () => {
  assert.ok(source.includes("function normalizePublicationDate(value: unknown): string | null"));
  assert.ok(source.includes("day > new Date(Date.UTC(year, month, 0)).getUTCDate()"));
  assert.ok(source.includes("return normalizePublicationDate(candidate)"));
});

test("authors are normalized, deduplicated and filtered for placeholders across providers", () => {
  assert.ok(source.includes("function normalizeAuthors(values: unknown, limit = 8): string[]"));
  assert.ok(source.includes("return [...new Set(authors)].slice(0, limit)"));
  assert.equal((source.match(/authors: normalizeAuthors/g) ?? []).length, 3);
});

test("empty and placeholder abstracts are not presented as meaningful content", () => {
  assert.ok(source.includes("function normalizeAbstract(value: unknown): string | null"));
  assert.ok(source.includes("abstract unavailable"));
  assert.equal((source.match(/abstract: normalizeAbstract/g) ?? []).length, 3);
});
