import { describe, expect, it } from "vitest";
import {
  buildExplicitPatentTrialLinks,
  extractNctIds,
} from "../lib/patent-trial-linking.mjs";

describe("extractNctIds", () => {
  it("extracts canonical NCT identifiers and removes duplicates", () => {
    expect(extractNctIds([
      "Clinical study NCT01234567 and nct 76543210",
      "https://clinicaltrials.gov/study/NCT01234567",
    ])).toEqual(["NCT01234567", "NCT76543210"]);
  });

  it("does not accept partial or malformed identifiers", () => {
    expect(extractNctIds(["NCT1234567", "NCT123456789", "XNCT12345678", "NCTABCDEFGH"])).toEqual([]);
  });
});

describe("buildExplicitPatentTrialLinks", () => {
  const trial = {
    source_type: "clinical_trial",
    external_id: "NCT01234567",
    original_url: "https://clinicaltrials.gov/study/NCT01234567",
  };

  it("links a patent only when its own evidence text explicitly cites the NCT ID", () => {
    const patent = {
      source_type: "patent",
      external_id: "EPO-EP-123456-A1",
      title_en: "Engineered cell composition",
      summary_en: "Related study: NCT01234567.",
      original_url: "https://patents.example/123456",
    };
    expect(buildExplicitPatentTrialLinks([trial, patent])).toEqual([{
      patent_external_id: "EPO-EP-123456-A1",
      patent_url: "https://patents.example/123456",
      trial_external_id: "NCT01234567",
      trial_url: trial.original_url,
      evidence_field: "explicit_nct_reference",
      evidence_value: "NCT01234567",
      confidence: "high",
    }]);
  });

  it("does not infer links from a shared company name or technology", () => {
    const patent = {
      source_type: "patent",
      company: "Example Bio",
      title_en: "CAR-T platform",
      summary_en: "Example Bio develops CAR-T products.",
    };
    expect(buildExplicitPatentTrialLinks([trial, patent])).toEqual([]);
  });

  it("ignores NCT references on non-patent records and deduplicates repeated references", () => {
    const patent = {
      source_type: "patent",
      external_id: "PAT-1",
      summary_en: "NCT01234567; see also NCT01234567",
      title_en: "Patent referencing NCT01234567",
    };
    expect(buildExplicitPatentTrialLinks([trial, patent, {
      source_type: "news",
      summary_en: "NCT01234567",
    }])).toHaveLength(1);
  });
});
