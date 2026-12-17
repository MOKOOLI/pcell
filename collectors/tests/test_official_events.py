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

    def test_reads_start_date_from_event_title_when_title_contains_date_range(self):
        calendar = {
            "key": "ebmt-events",
            "name": "EBMT",
            "url": "https://www.ebmt.org/events",
            "host": "ebmt.org",
        }
        html_content = (
            '<article><a href="/events/myeloid-meeting">'
            'Event Transplantation and Cellular Therapy in Myeloid Malignancies '
            'Meeting Jan 21, 2027 - Jan 22, 2027 / Paris, France Discover more'
            '</a></article>'
        )

        records = parse_calendar_html(html_content, calendar)

        self.assertEqual(len(records), 1)
        self.assertIn("event-date:2027-01-21", records[0]["tags"])

    def test_reads_start_date_when_year_follows_a_date_range(self):
        calendar = {
            "key": "ebmt-events",
            "name": "EBMT",
            "url": "https://www.ebmt.org/events",
            "host": "ebmt.org",
        }
        html_content = (
            '<article><a href="/events/annual-meeting">'
            '53rd Annual Meeting of the EBMT Apr 11 - 14, 2027 / Rotterdam'
            '</a></article>'
        )

        records = parse_calendar_html(html_content, calendar)

        self.assertEqual(len(records), 1)
        self.assertIn("event-date:2027-04-11", records[0]["tags"])

    def test_reads_machine_readable_event_date_near_official_link(self):
        calendar = {
            "key": "asgct-events",
            "name": "ASGCT",
            "url": "https://www.asgct.org/events",
            "host": "asgct.org",
        }
        html_content = (
            '<article><time datetime="2027-05-12">May 12</time>'
            '<a href="/events/annual-conference">Annual Conference</a></article>'
        )

        records = parse_calendar_html(html_content, calendar)

        self.assertEqual(len(records), 1)
        self.assertIn("event-date:2027-05-12", records[0]["tags"])

    def test_reads_json_ld_start_date_near_official_link(self):
        calendar = {
            "key": "isscr-events",
            "name": "ISSCR",
            "url": "https://www.isscr.org/upcoming-events",
            "host": "isscr.org",
        }
        html_content = (
            '<script type="application/ld+json">{"@type":"Event",'
            '"startDate":"2027-09-18T09:00:00Z"}</script>'
            '<a href="/events/annual-meeting">Annual Meeting</a>'
        )

        records = parse_calendar_html(html_content, calendar)

        self.assertEqual(len(records), 1)
        self.assertIn("event-date:2027-09-18", records[0]["tags"])


    def test_matches_page_level_json_ld_event_date_outside_card_snippet(self):
        calendar = {
            "key": "isscr-events",
            "name": "ISSCR",
            "url": "https://www.isscr.org/upcoming-events",
            "host": "isscr.org",
        }
        html_content = (
            '<script type="application/ld+json">'
            '{"@context":"https://schema.org","@graph":[{"@type":"Event",'
            '"name":"ISSCR Annual Meeting 2027",'
            '"url":"https://www.isscr.org/events/annual-meeting-2027",'
            '"startDate":"2027-06-21T09:00:00-04:00"}]}'
            '</script>'
            + (" " * 2200)
            + '<a href="/events/annual-meeting-2027">ISSCR Annual Meeting 2027</a>'
        )

        records = parse_calendar_html(html_content, calendar)

        self.assertEqual(len(records), 1)
        self.assertIn("event-date:2027-06-21", records[0]["tags"])

    def test_does_not_apply_an_unrelated_json_ld_event_date(self):
        calendar = {
            "key": "isscr-events",
            "name": "ISSCR",
            "url": "https://www.isscr.org/upcoming-events",
            "host": "isscr.org",
        }
        html_content = (
            '<script type="application/ld+json">'
            '{"@type":"Event","name":"Other Event",'
            '"url":"https://www.isscr.org/events/other",'
            '"startDate":"2027-06-21"}'
            '</script>'
            '<a href="/events/annual-meeting">Annual Meeting</a>'
        )

        records = parse_calendar_html(html_content, calendar)

        self.assertEqual(len(records), 1)
        self.assertFalse(any(tag.startswith("event-date:") for tag in records[0]["tags"]))


if __name__ == "__main__":
    unittest.main()
