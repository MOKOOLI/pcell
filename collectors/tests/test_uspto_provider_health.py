"""USPTO ODP provider telemetry regression tests."""
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import uspto


class FakeResponse:
    def raise_for_status(self):
        return None

    def json(self):
        return {"patentFileWrapperDataBag": []}


class FakeSession:
    def post(self, *args, **kwargs):
        return FakeResponse()


class FailedSession:
    def post(self, *args, **kwargs):
        raise RuntimeError("network failure")


class UsptoProviderHealthTests(unittest.TestCase):
    def test_successful_queries_record_merged_provider_health(self):
        item = {"patent_application_number": "US12345678"}
        with patch.dict(os.environ, {"USPTO_ODP_API_KEY": "test-key"}, clear=True), \
             patch("uspto.parse_records", return_value=[item]), \
             patch("uspto.save", return_value=1), \
             patch("uspto.record_provider_run") as telemetry:
            self.assertEqual(uspto.run(session=FakeSession()), 1)

        merged = telemetry.call_args
        self.assertEqual(merged.args[0], "USPTO ODP merged ingestion")
        self.assertEqual(merged.args[1], "success")
        self.assertEqual(merged.args[3], len(uspto.TERMS))
        self.assertEqual(merged.args[4], 1)

    def test_missing_key_skips_without_false_health_success(self):
        with patch.dict(os.environ, {}, clear=True), \
             patch("uspto.record_provider_run") as telemetry:
            self.assertEqual(uspto.run(), 0)
        telemetry.assert_not_called()

    def test_total_query_failure_is_recorded_and_propagated(self):
        with patch.dict(os.environ, {"USPTO_ODP_API_KEY": "test-key"}, clear=True), \
             patch("uspto.save", return_value=0), \
             patch("uspto.record_provider_run") as telemetry:
            with self.assertRaisesRegex(RuntimeError, "all USPTO ODP patent searches failed"):
                uspto.run(session=FailedSession())

        merged = telemetry.call_args
        self.assertEqual(merged.args[0], "USPTO ODP merged ingestion")
        self.assertEqual(merged.args[1], "failed")
        self.assertIn("queries failed", merged.kwargs.get("error", merged.args[5]))


if __name__ == "__main__":
    unittest.main()
