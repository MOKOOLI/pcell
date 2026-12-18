import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
import rss


class RssCompanyMonitorTests(unittest.TestCase):
    def test_rejects_google_news_spillover_from_another_company(self):
        self.assertFalse(rss._matches_company(
            "Bluebird Bio",
            "Airfield Bio Launches with $285 Million Series A",
        ))
        self.assertFalse(rss._matches_company(
            "CRISPR Therapeutics",
            "NV Therapeutics Announces Strategic Collaboration with Sobi",
        ))

    def test_accepts_company_aliases(self):
        self.assertTrue(rss._matches_company(
            "Kite / Gilead",
            "Kite Pharma reports a new cell therapy milestone",
        ))
        self.assertTrue(rss._matches_company(
            "Bristol Myers Squibb",
            "BMS announces a cell therapy update",
        ))
        self.assertTrue(rss._matches_company(
            "Kian Immune Cell",
            "Nikcell announces a new manufacturing milestone",
        ))

    def test_company_feed_event_tags_are_specific_and_queryable(self):
        tags = rss._company_event_tags(
            "NV Therapeutics Announces Strategic Collaboration with Sobi"
        )
        self.assertIn("event-type:partnership", tags)
        self.assertIn("event-class:partnership", tags)
        self.assertNotIn("event-type:financing-or-ma", tags)

        tags = rss._company_event_tags(
            "Bluebird Bio announces a $50 million Series A financing round"
        )
        self.assertIn("event-type:financing", tags)
        self.assertIn("event-class:financing", tags)

        tags = rss._company_event_tags("Kite Pharma signs an exclusive licensing agreement")
        self.assertIn("event-type:licensing", tags)

    def test_nv_therapeutics_is_monitored_as_its_own_company(self):
        self.assertTrue(any(
            name == "NV Therapeutics" and company == "NV Therapeutics"
            for name, _url, typ, company, _filt in rss.FEEDS
            if typ == "company"
        ))


if __name__ == "__main__":
    unittest.main()
