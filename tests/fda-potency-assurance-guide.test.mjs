import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/[lang]/regulatory/page.tsx", import.meta.url), "utf8");

test("FDA CGT potency assurance guide covers all five control strategy elements", () => {
  for (const label of [
    "FDA FINAL GUIDANCE",
    "PROCESS DESIGN",
    "PROCESS CONTROLS",
    "MATERIAL CONTROLS",
    "IN-PROCESS TESTING",
    "POTENCY LOT RELEASE",
  ]) {
    assert.ok(page.includes(label), `Missing FDA potency guidance element: ${label}`);
  }
});

test("FDA potency guidance is bilingual, correctly qualified and linked to official sources", () => {
  assert.match(page, /راهنمای نهایی FDA/);
  assert.match(page, /FDA final guidance/);
  assert.match(page, /nonbinding recommendations/);
  assert.match(page, /توصیه‌های غیرالزام‌آور/);
  assert.match(page, /potency-assurance-cellular-and-gene-therapy-products-guidance-industry/);
  assert.match(page, /cellular-gene-therapy-guidances/);
  assert.match(page, /upper acceptance limit/);
});
