import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import euraxess_jobs


FEED = """<?xml version="1.0" encoding="utf-8"?>
<rss xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>
<item><title>Postdoctoral researcher in CAR-T cell therapy</title>
<link>https://euraxess.ec.europa.eu/jobs/484829</link>
<description>Join a translational CAR-T cell therapy programme developing engineered T-cell treatments for leukemia.</description>
<pubDate>Thu, 03 Dec 26 07:58:01 +0100</pubDate>
<dc:creator>Example University</dc:creator><guid>484829</guid></item>
<item><title>PhD candidate in inflammatory bowel disease</title>
<link>https://euraxess.ec.europa.eu/jobs/484848</link>
<description>Research project on clinical diagnosis and inflammatory bowel disease.</description>
<pubDate>Thu, 03 Dec 26 08:21:26 +0100</pubDate>
<guid>484848</guid></item>
</channel></rss>"""


class EURAXESSJobsTests(unittest.TestCase):
    def test_parses_feed_and_keeps_only_direct_cgt_evidence(self):
        items = euraxess_jobs._parse_feed(FEED)
        records = [euraxess_jobs._item_record(item) for item in items]
        records = [record for record in records if record]
        self.assertEqual(len(items), 2)
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["opportunity_type"], "postdoc")
        self.assertEqual(records[0]["source_key"], "euraxess_jobs")
        self.assertEqual(records[0]["external_id"], "EURAXESS:484829")
        self.assertIsNone(records[0]["deadline"])
        self.assertIn("editorial verification", records[0]["source_attribution"])
        self.assertIn("Example University", records[0]["summary"])

    def test_rejects_non_euraxess_links(self):
        xml = FEED.replace(
            "https://euraxess.ec.europa.eu/jobs/484829",
            "https://evil.example/jobs/484829",
        )
        item = euraxess_jobs._parse_feed(xml)[0]
        self.assertIsNone(euraxess_jobs._item_record(item))

    def test_rejects_generic_biomedical_job_without_direct_cgt_evidence(self):
        xml = FEED.replace("Postdoctoral researcher in CAR-T cell therapy", "Postdoctoral researcher in oncology").replace(
            "Join a translational CAR-T cell therapy programme developing engineered T-cell treatments for leukemia.",
            "Join a translational oncology programme studying solid tumors.",
        )
        item = euraxess_jobs._parse_feed(xml)[0]
        self.assertIsNone(euraxess_jobs._item_record(item))

    def test_upsert_is_idempotent_and_returns_only_new_rows(self):
        record = euraxess_jobs._item_record(euraxess_jobs._parse_feed(FEED)[0])
        class Cursor:
            def __init__(self):
                self.calls = 0
            def execute(self, statement, params):
                self.calls += 1
            def fetchone(self):
                return (self.calls == 1,)
            def __enter__(self):
                return self
            def __exit__(self, *args):
                return False
        class Connection:
            def __init__(self):
                self.cursor_value = Cursor()
            def __enter__(self):
                return self
            def __exit__(self, *args):
                return False
            def cursor(self):
                return self.cursor_value
        connection = Connection()
        with patch.object(euraxess_jobs, "conn", return_value=connection):
            inserted = euraxess_jobs._upsert_opportunities([record, record])
        self.assertEqual(inserted, 1)
        self.assertEqual(connection.cursor_value.calls, 2)

    def test_run_records_health_and_never_auto_publishes(self):
        class Response:
            text = FEED
            status_code = 200
            def raise_for_status(self):
                return None
        class Session:
            def get(self, *args, **kwargs):
                return Response()
        with patch.object(euraxess_jobs, "_upsert_opportunities", return_value=1), \
             patch.object(euraxess_jobs, "record_provider_run") as health:
            result = euraxess_jobs.run(session=Session(), sleep=lambda _: None)
        self.assertEqual(result, {"seen": 2, "candidates": 1, "inserted": 1})
        self.assertEqual(health.call_args.args[0:2], ("EURAXESS Jobs RSS", "success"))


    def test_feed_retries_transient_service_unavailable(self):
        class Response:
            text = FEED
            status_code = 200
            def raise_for_status(self):
                return None
        class Session:
            def __init__(self):
                self.calls = 0
            def get(self, *args, **kwargs):
                self.calls += 1
                if self.calls == 1:
                    class Unavailable:
                        status_code = 503
                        def raise_for_status(self):
                            raise euraxess_jobs.requests.HTTPError("503")
                    return Unavailable()
                return Response()
        session = Session()
        with patch.object(euraxess_jobs, "_upsert_opportunities", return_value=1), \
             patch.object(euraxess_jobs, "record_provider_run"):
            result = euraxess_jobs.run(session=session, sleep=lambda _: None)
        self.assertEqual(session.calls, 2)
        self.assertEqual(result["candidates"], 1)

if __name__ == "__main__":
    unittest.main()
