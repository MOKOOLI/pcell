import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";

const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

test("clinical workspace defines tablet and phone viewport breakpoints", () => {
  assert.match(css, /@media\s*\(max-width:\s*768px\)/);
  assert.match(css, /@media\s*\(max-width:\s*430px\)/);
  assert.match(css, /@media\s*\(max-width:\s*390px\)/);
});

test("mobile layout prevents long text and metadata from forcing horizontal page overflow", () => {
  assert.match(css, /\.intel-wrap\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  assert.match(css, /\.pipeline-meta span\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  assert.match(css, /\.intel-table-wrap\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(css, /\.intel-search label, \.intel-search button\s*\{[^}]*min-width:\s*0/s);
});


test("desktop mega menus remain scrollable within the viewport", () => {
  const navigation = readFileSync(new URL("../app/pcell-navigation.css", import.meta.url), "utf8");
  assert.match(navigation, /\.nav-menu-v2\s*\{[^}]*max-height:\s*min\(70vh,\s*680px\)/s);
  assert.match(navigation, /\.nav-menu-v2\s*\{[^}]*overflow-y:\s*auto/s);
});
