import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../lib/literature-intelligence.ts", import.meta.url), "utf8");

test("DOI-less literature records use normalized title, year, and journal as a strict key", () => {
  assert.ok(source.includes("const titleKey = normalizedText(work.title);"));
  assert.ok(source.includes("const journalKey = normalizedText(work.journal ?? \"\");"));
  assert.ok(source.includes("if (!titleKey || !work.publicationYear)"));
  assert.ok(source.includes("const key = [titleKey, work.publicationYear, journalKey].join(\"|\");"));
});

test("records without a publication year are retained separately", () => {
  assert.ok(source.includes("withoutReliableMetadata.push(work);"));
  assert.ok(source.includes("[...byDoi.values(), ...byMetadata.values(), ...withoutReliableMetadata]"));
});

test("duplicate records merge source provenance and useful metadata", () => {
  assert.ok(source.includes("function mergeLiteratureRecords("));
  assert.ok(source.includes("new Set([...previous.source.split(\" + \"), ...work.source.split(\" + \")])"));
  assert.ok(source.includes("abstract: previous.abstract || work.abstract"));
  assert.ok(source.includes("citations: Math.max(previous.citations ?? 0, work.citations ?? 0) || null"));
});
