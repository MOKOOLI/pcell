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

    def test_empty_dataset_is_explicitly_empty_not_zero_global_activity(self):
        report = build_coverage_report([], [])
        self.assertEqual(report["records"]["total"], 0)
        self.assertIn("not a census", report["scope"])
        self.assertEqual(report["modalities"]["untagged_records"], 0)


if __name__ == "__main__":
    unittest.main()
