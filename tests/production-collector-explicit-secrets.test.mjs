import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("Production collector requires its dedicated migration secret with no generic fallback", async () => {
  const workflow = await readFile(new URL("../.github/workflows/collect-production.yml", import.meta.url), "utf8");
  assert.match(workflow, /PCELL_PRODUCTION_MIGRATION_DATABASE_URL:\s*\$\{\{\s*secrets\.PCELL_PRODUCTION_MIGRATION_DATABASE_URL\s*\}\}/);
  assert.doesNotMatch(workflow, /secrets\.DATABASE_URL/);
  assert.match(workflow, /PCELL_PRODUCTION_DATABASE_URL:\s*\$\{\{\s*secrets\.PCELL_PRODUCTION_DATABASE_URL\s*\}\}/);
  assert.match(workflow, /PCELL_PREVIEW_DATABASE_URL:\s*\$\{\{\s*secrets\.PCELL_PREVIEW_DATABASE_URL\s*\}\}/);
});
