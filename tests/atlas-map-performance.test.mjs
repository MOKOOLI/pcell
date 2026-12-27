import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const atlas = read("../components/GlobalCellAtlas.tsx");
const styles = read("../app/globals.css");

test("atlas uses detailed Natural Earth country boundaries split into static assets", () => {
  const parts = Array.from({ length: 7 }, (_, index) =>
    JSON.parse(read(`../public/data/world-countries-50m-${index + 1}.geojson`))
  );
  assert.equal(parts.reduce((sum, part) => sum + part.features.length, 0), 242);
  assert.ok(parts.every((part) => part.type === "FeatureCollection"));
  assert.ok(atlas.includes("world-countries-50m-"));
  assert.ok(atlas.includes("index + 1"));
  assert.ok(atlas.includes("Natural Earth 1:50m"));
});

test("atlas renders sites on canvas and clusters markers instead of mounting thousands of DOM buttons", () => {
  assert.ok(atlas.includes("mapCanvasRef"));
  assert.ok(atlas.includes("clustersRef"));
  assert.ok(atlas.includes("const buckets = new Map<string, AtlasCluster>"));
  assert.ok(atlas.includes("context.fillText"));
  assert.ok(atlas.includes("countryPathsRef"));
  assert.ok(atlas.includes("new Path2D()"));
  assert.ok(!atlas.includes('className="atlas-marker"'));
  assert.ok(!atlas.includes("visibleSites.map((site, index)"));
});

test("atlas zoom and pan are pointer-safe, bounded, and resettable", () => {
  assert.ok(atlas.includes("onWheel={"));
  assert.ok(atlas.includes("preventDefault()"));
  assert.ok(atlas.includes("onPointerMove={"));
  assert.ok(atlas.includes("setPointerCapture"));
  assert.ok(atlas.includes("Math.min(12,"));
  assert.ok(atlas.includes("setMapPan({ x: 0, y: 0 })"));
  assert.ok(atlas.includes("new ResizeObserver(draw)"));
  assert.ok(styles.includes(".atlas-map-canvas"));
  assert.ok(styles.includes(".atlas-map-controls"));
  assert.ok(styles.includes("touch-action:none"));
});

test("recruitment KPI is explicitly labelled as sites in Persian and English", () => {
  assert.ok(atlas.includes("مراکز در حال جذب"));
  assert.ok(atlas.includes("Recruiting sites"));
});


test("country explorer searches the complete country list and focuses the map on selected sites", () => {
  assert.ok(atlas.includes('className="atlas-country-search"'));
  assert.ok(atlas.includes("searchedCountries.map"));
  assert.ok(atlas.includes("const focusCountry = (name: string)"));
  assert.ok(atlas.includes("setMapZoom(nextZoom)"));
  assert.ok(atlas.includes("const selectedCountryStats"));
  assert.ok(atlas.includes("aria-pressed={country === name}"));
  assert.ok(styles.includes(".atlas-country-list"));
  assert.ok(styles.includes(".atlas-country-profile"));
});

test("study-site profile distinguishes registry facts from unavailable street addresses", () => {
  assert.ok(atlas.includes("STUDY SITE PROFILE"));
  assert.ok(atlas.includes("حامی اصلی"));
  assert.ok(atlas.includes("نشانی خیابانی"));
  assert.ok(atlas.includes("در رکورد عمومی منبع ارائه نشده"));
  assert.ok(atlas.includes("Not provided in the public registry"));
});
