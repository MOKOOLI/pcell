import unittest
from urllib.parse import parse_qs, urlsplit

from collectors.industry_radar import classify_event, collect_feed, detect_company_mentions, QUERIES


class FakeFeedParser:
    def __init__(self, entries):
        self.entries = entries
        self.requested_url = None

    def parse(self, url):
        self.requested_url = url
        return type("Feed", (), {"entries": self.entries})()


class IndustryRadarTests(unittest.TestCase):
    def test_event_classification_can_return_multiple_classes(self):
        labels = classify_event("Company announces FDA approval after Phase 2 topline results")
        self.assertIn("regulatory", labels)
        self.assertIn("clinical_milestone", labels)

    def test_unknown_event_is_explicitly_unclassified(self):
        self.assertEqual(classify_event("Cell therapy industry update"), ["industry_update"])

    def test_collect_feed_preserves_publisher_and_marks_aggregator_discovery(self):
        feed = FakeFeedParser([{
            "title": "Biotech announces $100m cell therapy financing",
            "link": "https://news.google.com/rss/articles/example",
            "summary": "A financing announcement.",
            "source": {"title": "Example Business Journal", "href": "https://example.com/news"},
            "published_parsed": (2026, 12, 9, 10, 30, 0, 0, 343, 0),
        }])

        records = collect_feed("cell therapy funding", "financing", session=feed)

        self.assertEqual(len(records), 1)
        record = records[0]
        self.assertEqual(record["source_name"], "Example Business Journal")
        self.assertEqual(record["source_type"], "industry_news")
        self.assertEqual(record["original_url"], "https://news.google.com/rss/articles/example")
        self.assertIn("discovery-source:google-news", record["tags"])
        self.assertIn("evidence-tier:unknown", record["tags"])
        self.assertIn("event-type:financing", record["tags"])
        self.assertEqual(record["source_confidence"], "discovery_lead")
        self.assertIn("when:14d", parse_qs(urlsplit(feed.requested_url).query)["q"][0])

    def test_google_news_is_not_mislabeled_as_primary_source(self):
        feed = FakeFeedParser([{
            "title": "Company announces cell therapy partnership",
            "link": "https://news.google.com/rss/articles/example",
            "source": {"title": "Google News", "href": "https://news.google.com"},
        }])
        record = collect_feed("cell therapy partnership", "partnership", session=feed)[0]
        self.assertIn("evidence-tier:aggregator", record["tags"])


    def test_curated_company_mention_requires_explicit_name(self):
        self.assertEqual(detect_company_mentions("Novartis reports new CAR-T data"), ["Novartis"])
        self.assertEqual(detect_company_mentions("A novel cell therapy company reports data"), [])

    def test_multiple_company_mentions_are_not_collapsed(self):
        mentions = detect_company_mentions("Novartis and Bristol Myers Squibb announce collaboration")
        self.assertEqual(mentions, ["Novartis", "Bristol Myers Squibb"])

    def test_radar_covers_core_industry_event_categories(self):
        categories = {name for name, _ in QUERIES}
        self.assertTrue({
            "financing", "partnership", "merger_acquisition", "clinical_milestone",
            "regulatory", "manufacturing", "patent", "conference",
            "commercial_launch", "safety_signal",
        }.issubset(categories))


    def test_company_alias_matching_uses_real_word_boundaries(self):
        self.assertEqual(detect_company_mentions("Arcellx reports a clinical update"), ["Arcellx"])
        self.assertEqual(detect_company_mentions("Arcellxyz is not the same company"), [])
        self.assertEqual(detect_company_mentions("IOVANCE BIOTHERAPEUTICS"), ["Iovance Biotherapeutics"])

    def test_new_modality_and_manufacturing_queries_are_present(self):
        labels = {label for label, _ in QUERIES}
        self.assertTrue({
            "treg_therapy",
            "gamma_delta_t",
            "dendritic_cell",
            "cord_blood_hsc",
            "allogeneic_off_the_shelf",
            "cell_manufacturing_automation",
            "cell_derived_vesicles",
        }.issubset(labels))


if __name__ == "__main__":
    unittest.main()
