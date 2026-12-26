import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const data = readFileSync(join(root, "lib", "biobank-directory.ts"), "utf8");
const page = readFileSync(join(root, "app", "[lang]", "biobanks", "page.tsx"), "utf8");
const component = readFileSync(join(root, "components", "BiobankDirectory.tsx"), "utf8");
const nav = readFileSync(join(root, "components", "SiteNav.tsx"), "utf8");
const sitemap = readFileSync(join(root, "app", "sitemap.ts"), "utf8");

test("biobank network has bilingual route metadata and static generation", () => {
  assert.match(page, /generateStaticParams/);
  assert.match(page, /fa:\s*"\/fa\/biobanks"/);
  assert.match(page, /en:\s*"\/en\/biobanks"/);
  assert.match(page, /Global Biobank & Cell Resource Network/);
});

test("directory seed records distinguish banks, research biobanks and processing centres", () => {
  for (const id of [
    "royan-stem-cell-technology",
    "cleveland-cord-blood-center",
    "andalusia-cord-blood-bank",
    "abu-dhabi-stem-cells-center",
    "qatar-biobank",
    "anthony-nolan-cord-blood-bank",
    "nhs-cord-blood-bank",
    "jose-carreras-cord-blood-bank",
    "dkms-stem-cell-bank",
    "canadian-blood-services-cord-blood-bank",
    "bmdi-cord-blood-bank",
    "ebisc-ipsc-bank",
    "hellenic-cord-blood-bank",
    "cord-blood-bank-ankara",
    "unicatt-cord-blood-bank",
    "basel-cord-blood-bank",
    "sydney-cord-blood-bank",
    "queensland-cord-blood-bank",
    "hong-kong-red-cross-cord-blood-bank",
    "treviso-cord-blood-bank",
    "milano-cord-blood-bank",
    "stemcyte-cord-blood-bank",
    "public-cord-blood-bank-thessaloniki",
    "ottawa-biotherapeutics-manufacturing-center",
    "hong-kong-red-cross-cellular-therapy",
    "prince-of-wales-stem-cell-transplant-lab",
    "minderoo-childrens-cell-therapy-program",
  ]) assert.ok(data.includes(id), "Missing curated resource: " + id);
  assert.match(data, /"cord-blood-bank"/);
  assert.match(data, /"cell-therapy-processing"/);
  assert.match(data, /"research-biobank"/);
  assert.match(data, /"stem-cell-repository"/);
});

test("directory seed contains 27 unique records with traceable sources", () => {
  const ids = [...data.matchAll(/(?:id:\s*|"id":\s*)"([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, 27);
  assert.equal(new Set(ids).size, ids.length);
  assert.match(data, /"sources"/);
  assert.match(data, /https:\/\/accredited\.factglobal\.org/);
  assert.match(data, /https:\/\/www\.rsct\.ir\//);
  assert.match(data, /https:\/\/ebisc\.org\/ebisc_catalogue\.html/);
});

test("accreditation and directory evidence are not conflated", () => {
  assert.match(data, /"accreditor-listed"/);
  assert.match(data, /"independent-directory"/);
  assert.match(data, /"directory-listed"/);
  assert.match(data, /No current FACT or NetCord-FACT accreditation claim is made here/);
  assert.match(data, /not labelled as a general-purpose biobank/);
  assert.match(data, /currently not accepting new cord-blood units/i);
});

test("directory exposes search, country and resource-type filters in both languages", () => {
  assert.match(component, /type="search"/);
  assert.match(component, /setCountry/);
  assert.match(component, /setKind/);
  assert.match(component, /dir=\{fa \? "rtl" : "ltr"\}/);
  assert.match(component, /lang=\{lang\}/);
});

test("biobank network is discoverable in primary navigation and bilingual sitemap", () => {
  assert.match(nav, /\["biobanks", fa \?/);
  const routes = sitemap.match(/const routes = \[([\s\S]*?)\];/);
  assert.ok(routes);
  assert.match(routes[1], /"\/biobanks"/);
});

test("interactive global map is integrated with the active directory filters", () => {
  const map = readFileSync(join(root, "components", "GlobalResourceMap.tsx"), "utf8");
  const mapCss = readFileSync(join(root, "components", "GlobalResourceMap.module.css"), "utf8");
  assert.match(component, /GlobalResourceMap resources=\{filtered\} lang=\{lang\}/);
  assert.match(map, /aria-pressed=\{active\}/);
  assert.match(map, /city-level locations/);
  assert.match(map, /sample inventory/);
  assert.match(map, /const points: Record<string, Point>/);
  const resourceIds = [...data.matchAll(/(?:id:\s*|"id":\s*)"([^"]+)"/g)].map((match) => match[1]);
  const mappedIds = [...map.matchAll(/^\s*"([^"]+)":\s*\{ lat:/gm)].map((match) => match[1]);
  assert.equal(mappedIds.length, resourceIds.length, "Every directory record must have a map point");
  assert.deepEqual([...mappedIds].sort(), [...resourceIds].sort(), "Map points must match the directory records exactly");
  assert.match(mapCss, /@media\(max-width:560px\)/);
  assert.match(map, /setSelectedId\(nextItem\.item\.id\)/);
  assert.match(map, /regionShortcuts/);
  assert.match(map, /focusRegion\(region\)/);
  assert.match(map, /const markerGroups = useMemo/);
  assert.match(map, /Cycle through/);
  assert.match(mapCss, /\.markerCount/);
  for (const region of ["americas", "europe", "mena", "asia", "oceania"]) {
    assert.match(map, new RegExp(region));
  }
  assert.match(mapCss, /\.regionShortcuts/);
});
