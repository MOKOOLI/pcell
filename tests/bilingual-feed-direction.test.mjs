import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/[lang]/insights/page.tsx", import.meta.url), "utf8");

test("latest findings use automatic bidi direction for dynamic titles and English abstracts", () => {
  assert.match(page, /<h3 dir="auto">/);
  assert.match(page, /<p dir="auto">\{item\.summary\.length/);
  assert.match(page, /className="intel-sub" dir="auto"/);
  assert.match(page, /<span dir="auto">\{item\.source\}<\/span>/);
  assert.match(page, /<span dir="auto">\{item\.evidence\}<\/span>/);
});
