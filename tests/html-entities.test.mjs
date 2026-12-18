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

test("cleans HTML fragments and decodes entities without leaking markup", async () => {
  const { cleanImportedText } = await import("../lib/html-entities.mjs");
  assert.equal(cleanImportedText('<div>EBMT <strong>2027</strong></div><script>bad()</script><p>CAR-T &amp; gene therapy</p>'), "EBMT 2027 CAR-T & gene therapy");
});

test("handles encoded tags and whitespace in imported descriptions", async () => {
  const { cleanImportedText } = await import("../lib/html-entities.mjs");
  assert.equal(cleanImportedText("&lt;p&gt;Online&nbsp;session&lt;/p&gt;"), "Online session");
});
