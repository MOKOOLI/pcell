import sys
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
from pubmed import pubmed_publication_date


class PubMedPublicationDateTests(unittest.TestCase):
    def parse(self, xml):
        return pubmed_publication_date(ET.fromstring(xml))

    def test_full_day_month_and_year_are_preserved(self):
        self.assertEqual(self.parse("<PubDate><Year>2026</Year><Month>Feb</Month><Day>9</Day></PubDate>"), "2026-02-09")

    def test_numeric_month_is_supported(self):
        self.assertEqual(self.parse("<PubDate><Year>2025</Year><Month>11</Month><Day>3</Day></PubDate>"), "2025-11-03")

    def test_year_only_does_not_invent_january_first(self):
        self.assertIsNone(self.parse("<PubDate><Year>2024</Year></PubDate>"))

    def test_month_without_day_does_not_invent_a_day(self):
        self.assertIsNone(self.parse("<PubDate><Year>2024</Year><Month>Mar</Month></PubDate>"))

    def test_invalid_calendar_date_is_rejected(self):
        self.assertIsNone(self.parse("<PubDate><Year>2024</Year><Month>Feb</Month><Day>31</Day></PubDate>"))


if __name__ == "__main__":
    unittest.main()
