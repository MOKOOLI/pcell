import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateEuropePmcResearchers,
  buildEuropePmcResearcherQuery,
} from "../lib/europepmc-researcher-discovery.mjs";

test("builds a surname-plus-initial Europe PMC author query and a safe fallback", () => {
  const result = buildEuropePmcResearcherQuery("Jennifer Doudna");
  assert.match(result.query, /AUTH:"Doudna J"/);
  assert.match(result.query, /AFF:"Jennifer Doudna"/);
  assert.match(result.query, /TITLE_ABS:"gene therapy"/);
  assert.match(result.profileUrl, /^https:\/\/europepmc\.org\/search\?query=/);
  assert.equal(result.institutionSearch, false);
});

test("uses the affiliation field for institution discovery", () => {
  const result = buildEuropePmcResearcherQuery("Stanford University");
  assert.equal(result.institutionSearch, true);
  assert.match(result.query, /^\(AFF:"Stanford University"\)/);
});

test("aggregates only authors with explicit CGT publication evidence", () => {
  const search = buildEuropePmcResearcherQuery("Jennifer Doudna");
  const authors = aggregateEuropePmcResearchers([
    {
      title: "CRISPR gene therapy for inherited disease",
      abstractText: "A gene therapy approach using CRISPR genome editing.",
      pubYear: "2025",
      citedByCount: 12,
      authorList: { author: [
        { fullName: "Jennifer A Doudna", firstName: "Jennifer", lastName: "Doudna", affiliation: "University of California" },
        { fullName: "Other Scientist", firstName: "Other", lastName: "Scientist", affiliation: "Other University" },
      ] },
    },
    {
      title: "General cancer epidemiology",
      abstractText: "A population-based cancer epidemiology study.",
      pubYear: "2024",
      citedByCount: 100,
      authorList: { author: [
        { fullName: "Jennifer A Doudna", firstName: "Jennifer", lastName: "Doudna", affiliation: "University of California" },
      ] },
    },
  ], search);
  assert.equal(authors.length, 1);
  assert.equal(authors[0].name, "Jennifer A Doudna");
  assert.equal(authors[0].cgtEvidenceCount, 1);
  assert.equal(authors[0].citations, 12);
  assert.equal(authors[0].source, "Europe PMC");
});

test("does not invent an author when the name is not in the article author list", () => {
  const search = buildEuropePmcResearcherQuery("Jennifer Doudna");
  const authors = aggregateEuropePmcResearchers([{
    title: "CAR-T cell therapy",
    abstractText: "Cell therapy for cancer.",
    authorList: { author: [{ fullName: "Other Scientist", lastName: "Scientist" }] },
  }], search);
  assert.deepEqual(authors, []);
});

test("strips query operators before building the public search expression", () => {
  const result = buildEuropePmcResearcherQuery('Smith" OR *:*');
  assert.doesNotMatch(result.query, /\*:\*/);
  assert.doesNotMatch(result.query, /AUTH:"Smith" OR \*:\*"/);
});

test("supports a single-word institution search through author affiliations", () => {
  const search = buildEuropePmcResearcherQuery("Stanford");
  const authors = aggregateEuropePmcResearchers([{
    title: "CAR-T cell therapy in relapsed leukemia",
    abstractText: "Cell therapy outcomes in a clinical study.",
    pubYear: "2026",
    authorList: { author: [
      { fullName: "Alex Researcher", lastName: "Researcher", affiliation: "Stanford University School of Medicine" },
    ] },
  }], search);
  assert.equal(authors.length, 1);
  assert.equal(authors[0].name, "Alex Researcher");
});

test("reads Europe PMC's documented author-affiliation and raw ORCID fields", () => {
  const search = buildEuropePmcResearcherQuery("Stanford University");
  const authors = aggregateEuropePmcResearchers([{
    title: "CAR-T cell therapy in relapsed leukemia",
    abstractText: "Cell therapy outcomes in a clinical study.",
    pubYear: "2026",
    authorList: { author: [{
      fullName: "Alex Researcher",
      lastName: "Researcher",
      authorId: { type: "ORCID", value: "0000-0002-1767-9318" },
      authorAffiliationDetailsList: {
        authorAffiliation: [{ affiliation: "Stanford University School of Medicine" }],
      },
    }] },
  }], search);
  assert.equal(authors.length, 1);
  assert.equal(authors[0].institution, "Stanford University School of Medicine");
  assert.equal(authors[0].orcid, "https://orcid.org/0000-0002-1767-9318");
});

test("does not assign an institution when Europe PMC supplies no author-level affiliation", () => {
  const search = buildEuropePmcResearcherQuery("Stanford University");
  const authors = aggregateEuropePmcResearchers([{
    title: "CAR-T cell therapy",
    abstractText: "Cell therapy outcomes.",
    authorList: { author: [
      { fullName: "Alex Researcher", lastName: "Researcher" },
      { fullName: "Jamie Scientist", lastName: "Scientist" },
    ] },
  }], search);
  assert.deepEqual(authors, []);
});
