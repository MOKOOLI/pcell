import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/[lang]/events/page.tsx", import.meta.url), "utf8");

test("events page has a Neon-independent fallback sourced only from official organizers", () => {
  assert.match(page, /const OFFICIAL_FALLBACK_EVENTS: EventRecord\[\] = \[/);
  assert.equal((page.match(/event-source:official-organizer/g) || []).length, 5);
  assert.match(page, /eventResult\.available \? eventResult\.events : OFFICIAL_FALLBACK_EVENTS/);
  assert.match(page, /Listed by the official organizer/);
  assert.match(page, /source checked: 26 Dec 2026/);
});

test("official fallback contains dated primary-source events and excludes aggregator links", () => {
  for (const date of ["2027-01-14", "2027-01-21", "2027-05-03", "2027-10-17", "2027-10-26"]) {
    assert.ok(page.includes("event-date:" + date), "missing event date " + date);
  }
  assert.match(page, /https:\/\/annualmeeting\.asgct\.org\//);
  assert.match(page, /https:\/\/www\.esgct\.eu\/upcoming-events/);
  assert.match(page, /https:\/\/termis\.org\/meeting\//);
  assert.match(page, /https:\/\/isgct\.ie\/wp-content\//);
  assert.doesNotMatch(page, /allconferencealert|mainevent\.info|congressagenda\.com/);
});

test("database outage is disclosed while fallback counts remain useful", () => {
  assert.match(page, /Official-source event fallback/);
  assert.match(page, /The PCELL database is temporarily unavailable/);
  assert.match(page, /eventsAvailable \? upcoming\.length/);
  assert.match(page, /communityEventsAvailable/);
});
