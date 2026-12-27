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
  const parts = route.split("/").filter(Boolean);
  if (!parts.length) return existsSync(join(appRoot, "page.tsx"));
  let current = appRoot;
  for (const part of parts) {
    current = join(current, part);
    if (!existsSync(current)) return false;
  }
  return existsSync(join(current, "page.tsx")) || existsSync(join(current, "route.ts"));
}

function unique(values) { return [...new Set(values)]; }
function sitemapRoutes() {
  const block = sitemap.match(/const routes = \[([\s\S]*?)\];/);
  assert.ok(block, "Sitemap route list must be discoverable");
  return { block: block[1], routes: unique([...block[1].matchAll(/"([^"]*)"/g)].map((match) => match[1]).filter((route) => route.startsWith("/"))) };
}

test("every primary navigation destination resolves to an app route", () => {
  const routes = unique([...nav.matchAll(/\["([a-z0-9-]+)",\s*fa\s*\?/g)].map((match) => match[1]));
  const missing = routes.filter((route) => !routeExists(route));
  assert.deepEqual(missing, [], "Broken primary navigation destinations: " + missing.join(", "));
});

test("every homepage discovery module resolves to an app route", () => {
  const routes = unique([...home.matchAll(/\{href:"([a-z0-9-]+)"/g)].map((match) => match[1]));
  const missing = routes.filter((route) => !routeExists(route));
  assert.deepEqual(missing, [], "Broken homepage module destinations: " + missing.join(", "));
});

test("all specialized detail and utility routes expose a Persian-English switch", () => {
  const paths = [
    "companies/[slug]/page.tsx", "genes/[geneSymbol]/page.tsx", "pathways/[geneSymbol]/page.tsx",
    "products/[slug]/page.tsx", "proteins/[geneSymbol]/page.tsx", "structures/[geneSymbol]/page.tsx",
    "targets/[ensemblId]/page.tsx", "editorial/events/page.tsx", "editorial/opportunities/page.tsx",
    "editorial/scientists/page.tsx", "newsletter/confirm/page.tsx", "newsletter/unsubscribe/page.tsx",
  ];
  for (const path of paths) {
    const source = readFileSync(join(appRoot, path), "utf8");
    assert.match(source, /intel-lang|language-pill|language-switch|language-toggle/, "Missing language switch in " + path);
  }
});

test("dynamic gene, pathway, protein, structure and target detail routes remain implemented", () => {
  for (const path of ["genes/[geneSymbol]/page.tsx", "pathways/[geneSymbol]/page.tsx", "proteins/[geneSymbol]/page.tsx", "structures/[geneSymbol]/page.tsx", "targets/[ensemblId]/page.tsx"]) {
    assert.ok(existsSync(join(appRoot, path)), "Missing dynamic detail route: " + path);
  }
});

test("every localized sitemap route resolves to an app route", () => {
  const { routes } = sitemapRoutes();
  const missing = routes.filter((route) => !routeExists(route));
  assert.deepEqual(missing, [], "Sitemap entries without pages: " + missing.join(", "));
});

test("all high-value public hubs are discoverable in both localized sitemaps", () => {
  const { block } = sitemapRoutes();
  for (const route of [
    "/platform", "/academy", "/api", "/organizations", "/investments", "/investors",
    "/collaborations", "/research-development",
  ]) {
    assert.ok(block.includes('"' + route + '"'), "Missing public route from sitemap: " + route);
  }
  assert.ok(!block.includes('"/auth"'), "Private auth route must not be in the public sitemap");
  assert.ok(!block.includes('"/connect"'), "Private member workspace must not be in the public sitemap");
});

test("homepage social metadata follows the selected language", () => {
  assert.match(home, /twitter:\s*\{\s*card:\s*"summary_large_image",\s*title:\s*L\.site,\s*description:\s*L\.tagline\s*\}/);
});
