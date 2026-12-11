import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
from europepmc import exact_publication_date


class EuropePmcPublicationDateTests(unittest.TestCase):
    def test_full_iso_date_is_preserved(self):
        self.assertEqual(exact_publication_date("2026-04-23"), "2026-04-23")

    def test_year_only_is_not_promoted_to_a_full_date(self):
        self.assertIsNone(exact_publication_date("2025"))

    def test_year_month_is_not_promoted_to_a_full_date(self):
        self.assertIsNone(exact_publication_date("2025-07"))

    def test_invalid_date_is_rejected(self):
        self.assertIsNone(exact_publication_date("2025-02-30"))

    def test_non_string_is_rejected(self):
        self.assertIsNone(exact_publication_date(None))


if __name__ == "__main__":
    unittest.main()
