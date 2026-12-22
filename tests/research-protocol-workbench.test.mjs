import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const component = readFileSync(new URL("../components/ResearchProtocolWorkbench.tsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/[lang]/research-development/page.tsx", import.meta.url), "utf8");

test("protocol workbench covers core CGT protocol domains in Persian and English", () => {
  assert.match(component, /Research protocol workbench/);
  assert.match(component, /پیش‌نویس‌ساز پروتکل پژوهش/);
  for (const key of ["question", "product", "model", "design", "endpoints", "assays", "statistics", "ethics", "data"]) {
    assert.match(component, new RegExp(key));
  }
  assert.match(component, /role="progressbar"/);
});

test("protocol draft is browser-local, bounded and printable", () => {
  assert.match(component, /localStorage\.getItem/);
  assert.match(component, /localStorage\.setItem/);
  assert.match(component, /value\.slice\(0, 12000\)/);
  assert.match(component, /window\.print\(\)/);
  assert.match(component, /never sent to a server/);
  assert.match(component, /به معنی اعتبار علمی/);
});

test("research hub mounts the protocol workbench", () => {
  assert.match(page, /import ResearchProtocolWorkbench from "@\/components\/ResearchProtocolWorkbench"/);
  assert.match(page, /<ResearchProtocolWorkbench fa=\{fa\} \/>/);
});
