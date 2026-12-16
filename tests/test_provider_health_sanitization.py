import unittest
from unittest.mock import MagicMock, patch

from collectors import provider_health


class ProviderHealthSanitizationTests(unittest.TestCase):
    def test_redacts_bearer_and_named_credentials(self):
        message = (
            "request failed Authorization: Bearer abc.def_123 "
            "api_key=sk-live-secret client_secret:'hidden-value'"
        )
        safe = provider_health.sanitize_error(message)
        self.assertNotIn("abc.def_123", safe)
        self.assertNotIn("sk-live-secret", safe)
        self.assertNotIn("hidden-value", safe)
        self.assertIn("[REDACTED]", safe)

    def test_redacts_sensitive_url_query_parameters(self):
        safe = provider_health.sanitize_error(
            "HTTP 403 https://example.test/data?token=private123&mode=read"
        )
        self.assertNotIn("private123", safe)
        self.assertIn("mode=read", safe)

    def test_removes_control_characters_and_limits_length(self):
        safe = provider_health.sanitize_error("first\nsecond\tthird", limit=12)
        self.assertEqual(safe, "first second")

    def test_empty_error_is_none(self):
        self.assertIsNone(provider_health.sanitize_error(None))
        self.assertIsNone(provider_health.sanitize_error(""))

    def test_invalid_numeric_metrics_are_normalized(self):
        self.assertEqual(provider_health._safe_duration(float("nan")), 0)
        self.assertEqual(provider_health._safe_duration("not-a-number"), 0)
        self.assertEqual(provider_health._safe_count(-4), 0)
        self.assertEqual(provider_health._safe_count("invalid"), 0)

    def test_database_receives_redacted_error_and_safe_metrics(self):
        cursor = MagicMock()
        database = MagicMock()
        database.cursor.return_value.__enter__.return_value = cursor
        database.__enter__.return_value = database
        with patch.object(provider_health, "conn", return_value=database):
            provider_health.record_provider_run(
                "test provider",
                "failed",
                float("inf"),
                records_seen=-3,
                records_inserted="invalid",
                error="request failed api_key=secret123",
            )

        insert_call = cursor.execute.call_args_list[-1]
        params = insert_call.args[1]
        self.assertEqual(params[2:5], (0, 0, 0))
        self.assertNotIn("secret123", params[5])
        self.assertIn("[REDACTED]", params[5])

    def test_invalid_status_is_rejected(self):
        with self.assertRaises(ValueError):
            provider_health.record_provider_run("test", "unknown", 1)


if __name__ == "__main__":
    unittest.main()
