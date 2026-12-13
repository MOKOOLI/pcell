import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
import rss


class RssResilienceTests(unittest.TestCase):
    def test_invalid_feed_is_recorded_without_aborting_healthy_feed(self):
        feeds = [
            ("healthy", "https://example.org/healthy.rss", "news", None, False),
            ("blocked", "https://example.org/blocked.rss", "news", None, False),
        ]
        telemetry = []

        class Entry(dict):
            @property
            def link(self):
                return self["link"]

        parsed = [
            SimpleNamespace(bozo=False, entries=[Entry(title="Cell therapy update", link="https://example.org/story")]),
            SimpleNamespace(bozo=True, entries=[], bozo_exception="not XML"),
        ]

        with (
            patch.object(rss, "FEEDS", feeds),
            patch.object(rss.feedparser, "parse", side_effect=parsed),
            patch.object(rss, "save", return_value=1),
            patch.object(rss, "record_provider_run", side_effect=lambda *args: telemetry.append(args)),
        ):
            rss.run()

        self.assertEqual([(row[0], row[1]) for row in telemetry],
                         [("healthy", "success"), ("blocked", "failed")])
        self.assertIn("not XML", telemetry[1][-1])

    def test_database_write_failure_is_not_hidden_as_feed_outage(self):
        feeds = [("healthy", "https://example.org/healthy.rss", "news", None, False)]
        parsed = SimpleNamespace(bozo=False, entries=[])
        with (
            patch.object(rss, "FEEDS", feeds),
            patch.object(rss.feedparser, "parse", return_value=parsed),
            patch.object(rss, "save", side_effect=RuntimeError("database unavailable")),
        ):
            with self.assertRaisesRegex(RuntimeError, "database unavailable"):
                rss.run()


if __name__ == "__main__":
    unittest.main()
