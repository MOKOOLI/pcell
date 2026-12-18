import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const investments = readFileSync(new URL("../app/[lang]/investments/page.tsx", import.meta.url), "utf8");
const opportunities = readFileSync(new URL("../app/[lang]/opportunities/page.tsx", import.meta.url), "utf8");

test("corporate investment signal query keeps awarded grants out of deal signals", () => {
  const start = investments.indexOf("const [signalsRaw");
  const firstSql = investments.indexOf("      sql`", start);
  const end = investments.indexOf("      sql`", firstSql + 1);
  assert.notEqual(start, -1);
  assert.notEqual(firstSql, -1);
  assert.notEqual(end, -1);
  const signalQuery = investments.slice(firstSql, end);
  assert.match(signalQuery, /AND NOT \(COALESCE\(tags, ARRAY\[\]::text\[\]\) @> ARRAY\['event-type:grant-award'\]::text\[\]\)/);
  const allowList = signalQuery.match(/tags && ARRAY\[([^\]]*)\]::text\[\]/)?.[1] || "";
  assert.doesNotMatch(allowList, /event-type:grant-award|funding-award/);
});

test("investor mentions sourced from grant-award records are excluded", () => {
  assert.match(investments, /AND NOT \(n\.tags @> ARRAY\['event-type:grant-award'\]::text\[\]\)/);
});

test("opportunity board offers an explicit active-deadline filter", () => {
  assert.match(opportunities, /deadlineMode=sp\.deadline===\"all\"\?\"all\":\"active\"/);
  assert.match(opportunities, /deadline IS NULL OR deadline >= now\(\)/);
  assert.match(opportunities, /name=\"deadline\"/);
});

test("opportunity board explains that official eligibility must be checked", () => {
  assert.match(opportunities, /PCELL does not independently determine applicant eligibility/);
  assert.match(opportunities, /PCELL شرایط احراز را به‌صورت خودکار تأیید نمی‌کند/);
});
