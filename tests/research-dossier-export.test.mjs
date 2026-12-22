import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("research dossier export reads all four browser-local research tools without server submission", async () => {
  const source = await readFile(new URL("../components/ResearchDossierExport.tsx", import.meta.url), "utf8");
  for (const key of [
    "pcell:research-quality-gate:v1",
    "pcell:research-protocol-draft:v1",
    "pcell:cgt-assay-validation-plan:v1",
    "pcell:translation-readiness:v1",
  ]) assert.ok(source.includes(key), `missing storage key: ${key}`);
  assert.match(source, /JSON\.stringify\(payload, null, 2\)/);
  assert.match(source, /window\.open\(/);
  assert.match(source, /function escapeHtml/);
  assert.doesNotMatch(source, /fetch\s*\(/);
});
