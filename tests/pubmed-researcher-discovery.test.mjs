import test from "node:test";
import assert from "node:assert/strict";
import { discoverPubMedResearchers } from "../lib/pubmed-researcher-discovery.mjs";

function mockFetch() {
  const urls = [];
  const fetchImpl = async (url) => {
    const parsed = new URL(url);
    urls.push(parsed);
    if (parsed.pathname.endsWith("esearch.fcgi")) {
      return new Response(JSON.stringify({ esearchresult: { idlist: ["111", "222", "333"] } }), { status: 200 });
    }
    if (parsed.pathname.endsWith("esummary.fcgi")) {
      return new Response(JSON.stringify({
        result: {
          "111": { title: "CAR T cell therapy for relapsed leukemia", pubdate: "2026 Jan", authors: [{ name: "A. Researcher" }, { name: "B. Scientist" }] },
          "222": { title: "Gene therapy vector development for rare disease", pubdate: "2025", authors: [{ name: "A. Researcher" }] },
          "333": { title: "A general oncology outcomes study", pubdate: "2026", authors: [{ name: "C. Author" }] },
        },
      }), { status: 200 });
    }
    throw new Error("Unexpected URL " + parsed.href);
  };
  return { fetchImpl, urls };
}

test("PubMed fallback groups authors only from CGT-relevant records", async () => {
  const { fetchImpl, urls } = mockFetch();
  const authors = await discoverPubMedResearchers("A Researcher", fetchImpl);
  assert.equal(urls.length, 2);
  assert.equal(urls[0].searchParams.get("db"), "pubmed");
  assert.match(urls[0].searchParams.get("term"), /\[Author\]/);
  assert.match(urls[0].searchParams.get("term"), /\[Affiliation\]/);
  assert.equal(authors.length, 2);
  assert.equal(authors[0].name, "A. Researcher");
  assert.equal(authors[0].cgtEvidenceCount, 2);
  assert.equal(authors[0].source, "PubMed");
  assert.equal(authors[0].works, null);
  assert.equal(authors[1].name, "B. Scientist");
  assert.equal(authors[1].cgtEvidenceCount, 1);
  assert.ok(authors.every(author => author.id.startsWith("https://pubmed.ncbi.nlm.nih.gov/")));
});

test("PubMed fallback does not return empty authors or unrelated titles", async () => {
  const fetchImpl = async (url) => {
    const parsed = new URL(url);
    if (parsed.pathname.endsWith("esearch.fcgi")) {
      return new Response(JSON.stringify({ esearchresult: { idlist: ["999"] } }), { status: 200 });
    }
    return new Response(JSON.stringify({
      result: { "999": { title: "A general oncology outcomes study", authors: [{ name: "Unrelated Author" }, {}] } },
    }), { status: 200 });
  };
  assert.deepEqual(await discoverPubMedResearchers("Institute", fetchImpl), []);
});

test("PubMed fallback rejects provider errors instead of fabricating results", async () => {
  await assert.rejects(
    discoverPubMedResearchers("Researcher", async () => new Response("unavailable", { status: 503 })),
    /HTTP 503/,
  );
});

test("Short and empty searches do not call PubMed", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; throw new Error("must not run"); };
  assert.deepEqual(await discoverPubMedResearchers("a", fetchImpl), []);
  assert.deepEqual(await discoverPubMedResearchers("", fetchImpl), []);
  assert.equal(calls, 0);
});
