import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("scientist moderation does not trust a client-controlled role header", async () => {
  const source = await readFile(new URL("../app/api/editorial/scientists/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /x-pcell-editorial-role/);
  assert.match(source, /PCELL_SCIENTIST_REVIEW_TOKEN/);
  assert.match(source, /PCELL_OPPORTUNITY_REVIEW_TOKEN/);
  assert.match(source, /timingSafeEqual/);
  assert.match(source, /authorization/);
  assert.match(source, /Bearer/);
});
