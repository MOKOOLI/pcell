import unittest

from collectors.coverage_audit import build_coverage_report


class CoverageAuditTests(unittest.TestCase):
    def test_reports_observed_modality_coverage_and_untagged_rows(self):
        report = build_coverage_report([
            {"source_type": "clinical_trial", "title_en": "CAR-T study", "original_url": "https://clinicaltrials.gov/study/NCT1",
             "source_name": "ClinicalTrials.gov", "published_at": "2026-12-08", "tags": ["tech:car-t", "evidence-tier:primary"],
             "external_id": "NCT1", "trial_status": "RECRUITING", "trial_phase": "PHASE2", "countries": ["United States"]},
            {"source_type": "news", "title_en": "Cell therapy update", "original_url": "https://example.org/story",
             "source_name": "Example", "tags": []},
        ], [{"source_key": "ctg", "source_kind": "registry", "connection_status": "reachable", "last_checked_at": "2026-12-09T08:00:00Z", "last_success_at": "2026-12-09T08:00:00Z", "http_status": 200, "entries_seen": 1}])
        self.assertEqual(report["records"]["total"], 2)
        self.assertEqual(report["modalities"]["observed_tags"], [{"tag": "car-t", "records": 1}])
        self.assertEqual(report["modalities"]["untagged_records"], 1)
        self.assertEqual(report["geography"]["countries"], [{"country": "United States", "records": 1}])
        self.assertEqual(report["provenance"]["evidence_tiers"], {"not_tagged": 1, "primary": 1})
        self.assertEqual(report["metadata_quality"]["missing_field_counts"]["published_at"], 1)
        self.assertEqual(report["provenance"]["sources_checked"], 1)
        self.assertEqual(report["provenance"]["sources_with_successful_check"], 1)
        self.assertEqual(report["provenance"]["source_check_details"][0]["http_status"], 200)
        self.assertEqual(report["records"]["quality_by_source_type"]["clinical_trial"]["technology_tagged"], 1)
        self.assertEqual(report["records"]["quality_by_source_type"]["news"]["technology_untagged"], 1)
        self.assertEqual(report["records"]["quality_by_source_type"]["news"]["evidence_untagged"], 1)

    def test_flags_missing_trial_metadata_and_duplicate_trial_ids(self):
        base = {"source_type": "clinical_trial", "title_en": "Trial", "original_url": "https://example.org/a",
                "source_name": "Registry", "tags": [], "external_id": "NCT-DUP"}
        report = build_coverage_report([base, {**base, "original_url": "https://example.org/b"}], [])
        quality = report["metadata_quality"]
        self.assertEqual(quality["duplicate_trial_external_ids"], {"NCT-DUP": 2})
        self.assertEqual(quality["duplicate_trial_external_id_groups"], 1)
        self.assertEqual(quality["missing_field_counts"]["trial_status"], 2)
        self.assertEqual(quality["missing_field_counts"]["trial_phase"], 2)
        self.assertEqual(quality["missing_field_counts"]["trial_countries"], 2)

    def test_expected_modality_labels_match_persisted_taxonomy_tags(self):
        report = build_coverage_report([
            {"source_type": "news", "title_en": "EV therapy", "original_url": "https://example.org/ev",
             "source_name": "Example", "tags": ["tech:exosome---ev"]},
        ], [])
        expected = {item["modality"]: item["records"] for item in report["modalities"]["expected"]}
        self.assertEqual(expected["Exosome / EV"], 1)
        self.assertEqual(expected["CAR-T"], 0)

    def test_expected_modalities_include_gene_therapy_and_gene_editing(self):
        report = build_coverage_report([
            {"source_type": "journal", "title_en": "AAV and CRISPR paper",
             "original_url": "https://example.org/paper", "source_name": "Example",
             "tags": ["tech:aav-vector", "tech:crispr", "gene-therapy", "gene-editing"]},
        ], [])
        expected = {item["modality"]: item["records"] for item in report["modalities"]["expected"]}
        self.assertEqual(expected["AAV vector"], 1)
        self.assertEqual(expected["CRISPR"], 1)
        self.assertEqual(expected["Gene therapy"], 0)

    def test_reports_duplicate_url_candidates_and_source_freshness(self):
        report = build_coverage_report([
            {"source_type": "news", "original_url": "HTTPS://Example.org/story#top", "tags": []},
            {"source_type": "journal", "original_url": "https://example.org/story", "tags": []},
            {"source_type": "news", "original_url": "https://example.org/Other", "tags": []},
        ], [
            {"source_key": "fresh", "last_checked_at": "2026-12-09T08:00:00Z"},
            {"source_key": "aging", "last_checked_at": "2026-12-07T08:00:00Z"},
            {"source_key": "stale", "last_checked_at": "2026-12-01T08:00:00Z"},
            {"source_key": "never"},
        ], now="2026-12-09T09:00:00Z")
        quality = report["metadata_quality"]
        self.assertEqual(quality["duplicate_url_groups"], 1)
        self.assertEqual(quality["duplicate_url_records"], 2)
        self.assertEqual(quality["duplicate_url_candidates"], {"https://example.org/story": 2})
        self.assertEqual(report["provenance"]["source_freshness"], {
            "aging": 1, "fresh": 1, "never_checked": 1, "stale": 1
        })

    def test_redacts_sensitive_query_parameters_from_duplicate_url_candidates(self):
        report = build_coverage_report([
            {"source_type": "news", "original_url": "https://example.org/story?api_key=secret123&lang=en", "tags": []},
            {"source_type": "journal", "original_url": "https://example.org/story?lang=en", "tags": []},
        ], [])
        candidates = report["metadata_quality"]["duplicate_url_candidates"]
        self.assertEqual(candidates, {"https://example.org/story?lang=en": 2})
        self.assertNotIn("secret123", str(report))

    def test_whitespace_only_trial_fields_are_missing(self):
        report = build_coverage_report([{
            "source_type": "clinical_trial", "external_id": "  ",
            "trial_status": " ", "trial_phase": "   ", "countries": [" "],
            "tags": [],
        }], [])
        missing = report["metadata_quality"]["missing_field_counts"]
        self.assertEqual(missing["trial_external_id"], 1)
        self.assertEqual(missing["trial_status"], 1)
        self.assertEqual(missing["trial_phase"], 1)
        self.assertEqual(missing["trial_countries"], 1)

    def test_empty_dataset_is_explicitly_empty_not_zero_global_activity(self):
        report = build_coverage_report([], [])
        self.assertEqual(report["records"]["total"], 0)
        self.assertIn("not a census", report["scope"])
        self.assertEqual(report["modalities"]["untagged_records"], 0)

    def test_report_contains_generation_timestamp(self):
        report = build_coverage_report([], [], now="2026-12-09T09:00:00Z")
        self.assertEqual(report["generated_at"], "2026-12-09T09:00:00+00:00")


if __name__ == "__main__":
    unittest.main()
