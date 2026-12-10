import unittest
from unittest.mock import Mock, call, patch

from collectors import epo_ops


class EpoProviderHealthTests(unittest.TestCase):
    def _response(self, text="<root/>"):
        response = Mock()
        response.text = text
        response.raise_for_status.return_value = None
        return response

    @patch.dict("os.environ", {
        "EPO_OPS_CONSUMER_KEY": "test-key",
        "EPO_OPS_CONSUMER_SECRET": "test-secret",
    })
    @patch("collectors.epo_ops.time.sleep")
    @patch("collectors.epo_ops.record_provider_run")
    @patch("collectors.epo_ops.save", return_value=3)
    @patch("collectors.epo_ops._access_token", return_value="test-token")
    def test_records_each_query_and_aggregate_success(
        self, token, save, record_health, sleep
    ):
        session = Mock()
        session.get.return_value = self._response()
        self.assertEqual(epo_ops.run(session=session), 3)
        self.assertEqual(session.get.call_count, len(epo_ops.TERMS))
        query_calls = [
            entry for entry in record_health.call_args_list
            if entry.args[0].startswith("EPO OPS query ")
        ]
        self.assertEqual(len(query_calls), len(epo_ops.TERMS))
        self.assertTrue(all(entry.args[1] == "success" for entry in query_calls))
        aggregate = [
            entry for entry in record_health.call_args_list
            if entry.args[0] == "EPO OPS merged ingestion"
        ]
        self.assertEqual(len(aggregate), 1)
        self.assertEqual(aggregate[0].args[1], "success")
        self.assertEqual(aggregate[0].kwargs["records_inserted"], 3)

    @patch.dict("os.environ", {
        "EPO_OPS_CONSUMER_KEY": "test-key",
        "EPO_OPS_CONSUMER_SECRET": "test-secret",
    })
    @patch("collectors.epo_ops.time.sleep")
    @patch("collectors.epo_ops.record_provider_run")
    @patch("collectors.epo_ops.save", return_value=1)
    @patch("collectors.epo_ops._access_token", return_value="test-token")
    def test_partial_query_failure_is_visible_after_saving_successful_results(
        self, token, save, record_health, sleep
    ):
        session = Mock()
        session.get.side_effect = [
            RuntimeError("temporary EPO error"),
            *[self._response() for _ in range(len(epo_ops.TERMS) - 1)],
        ]
        with self.assertRaisesRegex(RuntimeError, "1/11 EPO OPS patent searches failed"):
            epo_ops.run(session=session)

        save.assert_called_once_with([])
        query_failures = [
            entry for entry in record_health.call_args_list
            if entry.args[0].startswith("EPO OPS query ")
            and entry.args[1] == "failed"
        ]
        self.assertEqual(len(query_failures), 1)
        aggregate = [
            entry for entry in record_health.call_args_list
            if entry.args[0] == "EPO OPS merged ingestion"
        ]
        self.assertEqual(len(aggregate), 1)
        self.assertEqual(aggregate[0].args[1], "failed")
        self.assertEqual(aggregate[0].kwargs["records_inserted"], 1)


if __name__ == "__main__":
    unittest.main()
