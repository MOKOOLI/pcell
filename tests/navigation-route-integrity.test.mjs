import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const appRoot = join(root, "app", "[lang]");
const nav = readFileSync(join(root, "components", "SiteNav.tsx"), "utf8");
const home = readFileSync(join(appRoot, "page.tsx"), "utf8");
const sitemap = readFileSync(join(root, "app", "sitemap.ts"), "utf8");

function routeExists(route) {
  const clean = route.replace(/^\/+|\/+$/g, "");
  if (!clean) return existsSync(join(appRoot, "page.tsx"));
  const parts = clean.split("/");
  let current = appRoot;
  for (const part of parts) {
    current = join(current, part);
    if (!existsSync(current)) return false;
  }
  return existsSync(join(current, "page.tsx")) || existsSync(join(current, "route.ts"));
}

function unique(values) { return [...new Set(values)]; }

test("every primary navigation destination resolves to an app route", () => {
  const routes = unique([...nav.matchAll(/\["([a-z0-9-]+)",\s*fa\s*\?/g)].map((match) => match[1]));
  const missing = routes.filter((route) => !routeExists(route));
  assert.deepEqual(missing, [], `Broken primary navigation destinations: ${missing.join(", ")}`);
});

test("every homepage discovery module resolves to an app route", () => {
  const routes = unique([...home.matchAll(/\{href:"([a-z0-9-]+)"/g)].map((match) => match[1]));
  const missing = routes.filter((route) => !routeExists(route));
  assert.deepEqual(missing, [], `Broken homepage module destinations: ${missing.join(", ")}`);
});

test("every localized sitemap route resolves to an app route", () => {
  const block = sitemap.match(/const routes = \[([\s\S]*?)\];/);
  assert.ok(block, "Sitemap route list must be discoverable");
  const routes = unique([...block[1].matchAll(/"([^"]*)"/g)].map((match) => match[1]).filter((route) => route.startsWith("/")));
  const missing = routes.filter((route) => !routeExists(route));
  assert.deepEqual(missing, [], `Sitemap entries without pages: ${missing.join(", ")}`);
});
