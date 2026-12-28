import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(new URL("../db/migrations/20261228_01_atomic_public_event_rate_limits.sql", import.meta.url), "utf8");
const questionRoute = await readFile(new URL("../app/api/events/[id]/questions/route.ts", import.meta.url), "utf8");
const submissionRoute = await readFile(new URL("../app/api/events/submissions/route.ts", import.meta.url), "utf8");

test("question rate limit and insert share one transaction-scoped advisory lock", () => {
  assert.match(migration, /pcell_submit_event_question/);
  assert.match(migration, /pg_advisory_xact_lock\s*\(/);
  assert.match(migration, /v_count >= 5/);
  assert.match(migration, /INSERT INTO pcell_event_questions[\s\S]*RETURNING id INTO v_question_id/);
  assert.match(questionRoute, /SELECT \* FROM pcell_submit_event_question/);
  assert.doesNotMatch(questionRoute, /SELECT count\(\)::int AS count FROM pcell_event_questions/);
});

test("event submission rate limit, duplicate check and insert share one transaction-scoped advisory lock", () => {
  assert.match(migration, /pcell_submit_event\(/);
  assert.match(migration, /pg_advisory_xact_lock\s*\(/);
  assert.match(migration, /v_count >= 5/);
  assert.match(migration, /lower\(event_url\) = lower\(p_event_url\)/);
  assert.match(migration, /INSERT INTO pcell_events[\s\S]*RETURNING id INTO v_event_id/);
  assert.match(submissionRoute, /SELECT \* FROM pcell_submit_event\(/);
  assert.doesNotMatch(submissionRoute, /SELECT count\(\)::int AS count FROM pcell_events/);
});

test("public event rate-limit migration is additive and defines no table or destructive operation", () => {
  assert.doesNotMatch(migration, /DROP\s+(TABLE|FUNCTION|COLUMN)/i);
  assert.doesNotMatch(migration, /TRUNCATE\s+/i);
  assert.doesNotMatch(migration, /CREATE\s+TABLE/i);
});
