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
  assert.match(atlas, /world-countries-50m-/);\n  assert.match(atlas, /index \\+ 1/);
  assert.match(atlas, /Natural Earth 1:50m/);
});

test("atlas renders sites on canvas and clusters markers instead of mounting thousands of DOM buttons", () => {
  assert.match(atlas, /mapCanvasRef/);
  assert.match(atlas, /clustersRef/);
  assert.match(atlas, /const buckets = new Map<string, AtlasCluster>/);
  assert.match(atlas, /context\\.fillText/);
  assert.doesNotMatch(atlas, /visibleSites\\.map\\(\\(site, index\\) =>/);
  assert.doesNotMatch(atlas, /className="atlas-marker"/);
});

test("atlas zoom and pan are pointer-safe, bounded, and resettable", () => {
  assert.match(atlas, /onWheel=\\{/);
  assert.match(atlas, /preventDefault\\(\\)/);
  assert.match(atlas, /onPointerMove=\\{/);
  assert.match(atlas, /setPointerCapture/);
  assert.match(atlas, /Math.min\\(12,/);
  assert.match(atlas, /setMapPan\\(\\{ x: 0, y: 0 \\}\\)/);
  assert.match(atlas, /new ResizeObserver\\(draw\\)/);
  assert.match(styles, /\\.atlas-map-canvas/);
  assert.match(styles, /\\.atlas-map-controls/);
  assert.match(styles, /touch-action:none/);
});

test("recruitment KPI is explicitly labelled as sites in Persian and English", () => {
  assert.match(atlas, /مراکز در حال جذب/);
  assert.match(atlas, /Recruiting sites/);
});
