import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("sitemap excludes the static investor alias when it canonicalizes to investments", async () => {
  const source = await readFile(new URL("../app/sitemap.ts", import.meta.url), "utf8");
  const routesBlock = source.match(/const routes = \[([\s\S]*?)\];/)?.[1] ?? "";
  assert.doesNotMatch(routesBlock, /["\']\/investors["\']/);
  assert.ok(source.includes("`/investors/${slug}`"), "dynamic investor detail URLs remain discoverable");
});
