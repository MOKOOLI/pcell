import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("tablet widths retain an accessible mobile navigation trigger", () => {
  assert.match(css, /@media\s*\(min-width:\s*701px\)\s*and\s*\(max-width:\s*850px\)/);
  assert.match(css, /\.home-shell \.home-topbar nav\.pcell-nav-v2\s*\{[^}]*display:flex!important/);
  assert.match(css, /\.home-shell \.home-topbar nav\.pcell-nav-v2 \.mobile-menu-trigger-v2\s*\{[^}]*display:inline-flex!important/);
  assert.match(css, /\.home-shell \.home-topbar nav\.pcell-nav-v2 \.desktop-nav-v2\s*\{[^}]*display:none!important/);
});
