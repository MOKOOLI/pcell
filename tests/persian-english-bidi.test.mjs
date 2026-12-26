import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("Persian pages preserve RTL blocks while resolving English text blocks as LTR", () => {
  assert.match(css, /html\[dir="rtl"\].*unicode-bidi:\s*plaintext/s);
  assert.match(css, /\[lang="en"\]/);
  assert.match(css, /\[lang\^="en-"\]/);\n  assert.match(css, /:lang\\(en\\)/);
  assert.match(css, /\[dir="ltr"\]/);
  assert.match(css, /direction:\s*ltr/);
  assert.match(css, /unicode-bidi:\s*isolate/);
});

test("English-oriented inputs remain LTR inside Persian pages", () => {
  assert.match(css, /input\[type="email"\]/);
  assert.match(css, /input\[type="url"\]/);
  assert.match(css, /textarea\.ltr/);
});
