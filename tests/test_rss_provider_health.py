import unittest
from types import SimpleNamespace
from unittest.mock import patch

from collectors import rss


class RssProviderHealthTests(unittest.TestCase):
    def test_scientific_and_news_feeds_have_distinct_source_types(self):
        source_types = {name: source_type for name, _url, source_type, _company, _filter in rss.FEEDS}
        self.assertEqual(source_types["bioRxiv"], "preprint")
        self.assertEqual(source_types["medRxiv"], "preprint")
        self.assertEqual(source_types["Nature News"], "news")

    def test_database_write_failure_remains_fatal(self):
        feeds = [
            ("working-feed", "https://example.org/working.rss", "news", None, False),
        ]
        telemetry = []

        def record_side_effect(provider, status, duration, seen, inserted, error=None):
            telemetry.append((provider, status, seen, inserted, error))

        with patch.object(rss, "FEEDS", feeds), \
             patch.object(rss.feedparser, "parse", return_value=SimpleNamespace(bozo=False, entries=[])), \
             patch.object(rss, "save", side_effect=RuntimeError("simulated database write failure")), \
             patch.object(rss, "record_provider_run", side_effect=record_side_effect):
            with self.assertRaisesRegex(RuntimeError, "database write failure"):
                rss.run()

        self.assertEqual(telemetry, [])


if __name__ == "__main__":
    unittest.main()
