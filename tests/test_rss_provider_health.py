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

    def test_partial_feed_failure_is_recorded_and_fails_module_run(self):
        feeds = [
            ("working-feed", "https://example.org/working.rss", "news", None, False),
            ("broken-feed", "https://example.org/broken.rss", "news", None, False),
        ]
        telemetry = []
        save_calls = {"count": 0}

        def save_side_effect(_items):
            save_calls["count"] += 1
            if save_calls["count"] == 2:
                raise RuntimeError("simulated database write failure")
            return 0

        def record_side_effect(provider, status, duration, seen, inserted, error=None):
            telemetry.append((provider, status, seen, inserted, error))

        with patch.object(rss, "FEEDS", feeds), \
             patch.object(rss.feedparser, "parse", return_value=SimpleNamespace(bozo=False, entries=[])), \
             patch.object(rss, "save", side_effect=save_side_effect), \
             patch.object(rss, "record_provider_run", side_effect=record_side_effect):
            with self.assertRaisesRegex(RuntimeError, "broken-feed"):
                rss.run()

        self.assertEqual(
            [(row[0], row[1]) for row in telemetry],
            [("working-feed", "success"), ("broken-feed", "failed")],
        )
        self.assertIn("simulated database write failure", telemetry[1][4])


if __name__ == "__main__":
    unittest.main()
