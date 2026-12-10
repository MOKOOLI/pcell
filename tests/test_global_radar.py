import unittest
from urllib.parse import parse_qs, urlsplit

from collectors.global_radar import collect_feed, QUERIES


class FakeFeedParser:
    def __init__(self, entries):
        self.entries = entries
        self.requested_url = None

    def parse(self, url):
        self.requested_url = url
        return type("Feed", (), {"entries": self.entries})()


class GlobalRadarTests(unittest.TestCase):
    def test_google_news_query_is_encoded_and_time_bounded(self):
        feed = FakeFeedParser([])
        collect_feed("FDA CBER", '"FDA CBER" cell therapy OR gene therapy', "regulatory", session=feed)
        query = parse_qs(urlsplit(feed.requested_url).query)["q"][0]
        self.assertIn("when:14d", query)
        self.assertIn('"FDA CBER"', query)
        self.assertIn(" OR ", query)

    def test_preserves_publisher_and_separates_discovery_aggregator(self):
        feed = FakeFeedParser([{
            "title": "FDA grants approval to a CAR-T cell therapy",
            "summary": "A regulatory decision for cell therapy.",
            "link": "https://news.google.com/rss/articles/example",
            "source": {"title": "Example Medical Journal", "href": "https://example.org/article"},
            "published_parsed": (2026, 12, 9, 10, 30, 0, 0, 343, 0),
        }])
        records = collect_feed("FDA CBER", '"FDA CBER" cell therapy', "regulatory", session=feed)
        self.assertEqual(len(records), 1)
        record = records[0]
        self.assertEqual(record["source_name"], "Example Medical Journal")
        self.assertEqual(record["source_type"], "news")
        self.assertIn("discovery-source:google-news", record["tags"])
        self.assertIn("discovery-topic:regulatory", record["tags"])
        self.assertIn("discovery-query:fda-cber", record["tags"])
        self.assertIn("evidence-tier:unknown", record["tags"])
        self.assertIn("publisher-url:https://example.org/article", record["tags"])
        self.assertEqual(record["source_confidence"], "discovery_lead")

    def test_google_news_publisher_href_is_explicitly_marked_as_attribution(self):
        feed = FakeFeedParser([{
            "title": "FDA grants approval to a CAR-T cell therapy",
            "summary": "A regulatory decision for cell therapy.",
            "link": "https://news.google.com/rss/articles/example",
            "source": {"title": "FDA", "href": "https://www.fda.gov/news/example"},
        }])
        record = collect_feed("FDA CBER", "cell therapy", "regulatory", session=feed)[0]
        self.assertIn("publisher-attribution:google-news-metadata", record["tags"])
        self.assertIn("publisher-url:https://www.fda.gov/news/example", record["tags"])

    def test_malformed_publisher_port_is_not_saved_as_direct_link(self):
        feed = FakeFeedParser([{
            "title": "A university reports new CAR-T cell therapy results",
            "link": "https://news.google.com/rss/articles/example",
            "source": {"title": "Example Publisher", "href": "https://example.org:70000/article"},
        }])
        record = collect_feed("FDA CBER", "cell therapy", "regulatory", session=feed)[0]
        self.assertFalse(any(tag.startswith("publisher-url:") for tag in record["tags"]))
        self.assertNotIn("publisher-attribution:google-news-metadata", record["tags"])

    def test_invalid_publisher_url_is_not_saved_as_direct_link(self):
        feed = FakeFeedParser([{
            "title": "A university reports new CAR-T cell therapy results",
            "link": "https://news.google.com/rss/articles/example",
            "source": {"title": "Example Publisher", "href": "https://user:pass@example.org/article"},
        }])
        record = collect_feed("FDA CBER", "cell therapy", "regulatory", session=feed)[0]
        self.assertFalse(any(tag.startswith("publisher-url:") for tag in record["tags"]))

    def test_missing_publisher_is_not_mislabeled_as_regulator(self):
        feed = FakeFeedParser([{
            "title": "A university reports new CAR-T cell therapy results",
            "link": "https://news.google.com/rss/articles/example",
        }])
        record = collect_feed("FDA CBER", "cell therapy", "regulatory", session=feed)[0]
        self.assertEqual(record["source_name"], "Google News discovery (FDA CBER query)")
        self.assertIn("evidence-tier:aggregator", record["tags"])

    def test_all_query_categories_remain_available(self):
        labels = {domain for _, _, domain in QUERIES}
        self.assertTrue({"regulatory", "institution", "society", "industry", "manufacturing", "investment"}.issubset(labels))


if __name__ == "__main__":
    unittest.main()
