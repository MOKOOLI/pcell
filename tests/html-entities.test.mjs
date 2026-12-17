import test from "node:test";
import assert from "node:assert/strict";
import { decodeHtmlEntities } from "../lib/html-entities.mjs";

test("decodes common named entities in scientific titles and abstracts", () => {
  assert.equal(decodeHtmlEntities("CAR-T &amp; gene therapy &mdash; patient&rsquo;s outcome"), "CAR-T & gene therapy — patient’s outcome");
});

test("decodes decimal and hexadecimal numeric entities", () => {
  assert.equal(decodeHtmlEntities("T cell &#946; / &#x03B3;"), "T cell β / γ");
});

test("leaves unknown named entities intact", () => {
  assert.equal(decodeHtmlEntities("x &unknownentity; y"), "x &unknownentity; y");
});

test("does not decode non-strings or alter plain text", () => {
  assert.equal(decodeHtmlEntities("CAR-T"), "CAR-T");
  assert.equal(decodeHtmlEntities(null), null);
});

test("replaces invalid Unicode scalar values safely", () => {
  assert.equal(decodeHtmlEntities("&#xD800;"), "�");
});
