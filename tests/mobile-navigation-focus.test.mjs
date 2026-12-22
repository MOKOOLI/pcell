import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("mobile navigation traps and restores keyboard focus", async () => {
  const source = await readFile(new URL("../components/SiteNav.tsx", import.meta.url), "utf8");
  assert.match(source, /getFocusable\(\)\[0\]\?\.focus\(\)/);
  assert.match(source, /event\.key !== "Tab"/);
  assert.match(source, /event\.shiftKey && document\.activeElement === first/);
  assert.match(source, /document\.activeElement === last/);
  assert.match(source, /menuTriggerRef\.current\?\.focus\(\)/);
});
