"""Regression tests for publication-date precision in PubMed and Europe PMC."""
import sys
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from europepmc import _publication_date as europepmc_publication_date
from pubmed import _publication_date as pubmed_publication_date


class EuropePMCDateTests(unittest.TestCase):
    def test_year_only_january_first_placeholder_is_not_a_real_date(self):
        record = {
            "firstPublicationDate": "2027-01-01",
            "pubYear": "2027",
            "journalInfo": {"monthOfPublication": 0},
        }
        self.assertIsNone(europepmc_publication_date(record))

    def test_missing_month_does_not_fall_back_to_pub_year(self):
        record = {"pubYear": "2027", "journalInfo": {"monthOfPublication": 0}}
        self.assertIsNone(europepmc_publication_date(record))

    def test_precise_date_is_preserved(self):
        record = {
            "firstPublicationDate": "2026-11-18",
            "pubYear": "2026",
            "journalInfo": {"monthOfPublication": 11},
        }
        self.assertEqual(europepmc_publication_date(record), "2026-11-18")

    def test_explicit_january_month_is_not_discarded(self):
        record = {
            "firstPublicationDate": "2027-01-01",
            "pubYear": "2027",
            "journalInfo": {"monthOfPublication": 1},
        }
        self.assertEqual(europepmc_publication_date(record), "2027-01-01")


class PubMedDateTests(unittest.TestCase):
    def test_full_pubdate_is_parsed(self):
        article = ET.fromstring(
            "<PubmedArticle><MedlineCitation><Article><Journal><JournalIssue>"
            "<PubDate><Year>2026</Year><Month>Nov</Month><Day>18</Day></PubDate>"
            "</JournalIssue></Journal></Article></MedlineCitation></PubmedArticle>"
        )
        self.assertEqual(pubmed_publication_date(article), "2026-11-18")

    def test_full_electronic_article_date_is_preferred(self):
        article = ET.fromstring(
            "<PubmedArticle><MedlineCitation><Article>"
            "<ArticleDate DateType='Electronic'><Year>2026</Year><Month>11</Month>"
            "<Day>13</Day></ArticleDate><Journal><JournalIssue><PubDate>"
            "<Year>2027</Year></PubDate></JournalIssue></Journal>"
            "</Article></MedlineCitation></PubmedArticle>"
        )
        self.assertEqual(pubmed_publication_date(article), "2026-11-13")

    def test_year_only_pubdate_is_unknown(self):
        article = ET.fromstring(
            "<PubmedArticle><MedlineCitation><Article><Journal><JournalIssue>"
            "<PubDate><Year>2027</Year></PubDate>"
            "</JournalIssue></Journal></Article></MedlineCitation></PubmedArticle>"
        )
        self.assertIsNone(pubmed_publication_date(article))

    def test_invalid_calendar_date_is_unknown(self):
        article = ET.fromstring(
            "<PubmedArticle><MedlineCitation><Article><Journal><JournalIssue>"
            "<PubDate><Year>2026</Year><Month>Feb</Month><Day>30</Day></PubDate>"
            "</JournalIssue></Journal></Article></MedlineCitation></PubmedArticle>"
        )
        self.assertIsNone(pubmed_publication_date(article))


if __name__ == "__main__":
    unittest.main()
