"""Regression tests for official event calendar HTML parsing."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import official_events
from official_events import parse_calendar_html


class OfficialEventCalendarTests(unittest.TestCase):
    def test_parses_official_event_and_unescapes_nearby_html(self):
        calendar = {
            "key": "asgct-events",
            "name": "ASGCT",
            "url": "https://www.asgct.org/events",
            "host": "asgct.org",
        }
        html_content = (
            '<div>May 12, 2027 &amp; May 13, 2027 '
            '<a href="/events/annual-conference">Annual Conference 2027</a></div>'
        )

        records = parse_calendar_html(html_content, calendar)

        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["title_en"], "Annual Conference 2027")
        self.assertIn("May 12, 2027 & May 13, 2027", records[0]["summary_en"])
        self.assertEqual(
            records[0]["original_url"],
            "https://www.asgct.org/events/annual-conference",
        )

    def test_html_unescape_is_not_affected_by_module_name_shadowing(self):
        calendar = {
            "key": "asgct-events",
            "name": "ASGCT",
            "url": "https://www.asgct.org/events",
            "host": "asgct.org",
        }
        html_content = '<div>May 12, 2027 &amp; <a href="/events/annual-conference">Annual Conference 2027</a></div>'
        original = getattr(official_events, "html", None)
        official_events.html = "shadowed"
        try:
            records = parse_calendar_html(html_content, calendar)
        finally:
            if original is None:
                delattr(official_events, "html")
            else:
                official_events.html = original
        self.assertEqual(len(records), 1)
        self.assertIn("May 12, 2027 &", records[0]["summary_en"])

    def test_ignores_external_event_links(self):
        calendar = {
            "key": "asgct-events",
            "name": "ASGCT",
            "url": "https://www.asgct.org/events",
            "host": "asgct.org",
        }
        html_content = '<a href="https://example.com/conference">Conference</a>'

        self.assertEqual(parse_calendar_html(html_content, calendar), [])


if __name__ == "__main__":
    unittest.main()
