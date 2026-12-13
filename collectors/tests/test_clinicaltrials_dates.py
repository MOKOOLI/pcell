"""Unit tests for ClinicalTrials.gov date precision normalization."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from clinicaltrials import normalize_date


class NormalizeDateTests(unittest.TestCase):
    def test_full_date_is_preserved(self):
        self.assertEqual(normalize_date("2026-03-17"), "2026-03-17")

    def test_month_precision_uses_safe_date_but_raw_value_is_retained_by_caller(self):
        self.assertEqual(normalize_date("2026-03"), "2026-03-01")

    def test_year_precision_uses_safe_date_but_raw_value_is_retained_by_caller(self):
        self.assertEqual(normalize_date("2026"), "2026-01-01")

    def test_invalid_or_missing_dates_are_none(self):
        for value in ("2026-02-30", "2026-13", "not-a-date", "", None):
            with self.subTest(value=value):
                self.assertIsNone(normalize_date(value))


if __name__ == "__main__":
    unittest.main()
