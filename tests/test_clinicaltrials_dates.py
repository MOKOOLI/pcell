import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
from clinicaltrials import first_posted_date, normalize_date, normalize_nct_id
from common import source_evidence_tier, source_host_tag


class ClinicalTrialsDateTests(unittest.TestCase):
    def test_clinicaltrials_registry_provenance_tags_are_primary(self):
        url = "https://clinicaltrials.gov/study/NCT12345678"
        self.assertEqual(source_evidence_tier(url, "clinical_trial", "ClinicalTrials.gov"), "primary")
        self.assertEqual(source_host_tag(url), "publisher-host:clinicaltrials.gov")

    def test_full_date_is_preserved(self):
        self.assertEqual(normalize_date("2026-04-23"), "2026-04-23")

    def test_month_precision_uses_first_day(self):
        self.assertEqual(normalize_date("2029-03"), "2029-03-01")

    def test_year_precision_uses_first_day_of_year(self):
        self.assertEqual(normalize_date("2028"), "2028-01-01")

    def test_empty_or_unrecognized_precision_is_null(self):
        self.assertIsNone(normalize_date(None))
        self.assertIsNone(normalize_date("Spring 2028"))

    def test_first_posted_date_does_not_use_last_update(self):
        status = {
            "studyLastUpdatePostDateStruct": {"date": "2026-11-30"},
            "studyFirstPostDateStruct": {"date": "2024-02-15"},
        }
        self.assertEqual(first_posted_date(status), "2024-02-15")

    def test_first_posted_date_is_null_when_registry_does_not_supply_it(self):
        self.assertIsNone(first_posted_date({"studyLastUpdatePostDateStruct": {"date": "2026-11-30"}}))

    def test_nct_identifiers_require_exact_canonical_shape(self):
        self.assertEqual(normalize_nct_id("NCT01234567"), "NCT01234567")
        self.assertEqual(normalize_nct_id("nct01234567"), "NCT01234567")
        for value in ("NCT1234567", "NCT123456789", "XNCT01234567", "NCT01234567A", "NCTABCDEFGH", None):
            with self.subTest(value=value):
                self.assertIsNone(normalize_nct_id(value))

    def test_impossible_calendar_dates_are_rejected(self):
        for value in ("2026-02-30", "2026-13-01", "2026-00", "2026-13", "0000"):
            with self.subTest(value=value):
                self.assertIsNone(normalize_date(value))


if __name__ == "__main__":
    unittest.main()
