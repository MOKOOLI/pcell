"""Fake-DB contract tests for provider health telemetry."""
import importlib
import sys
import types
import unittest
from unittest.mock import patch


class FakeCursor:
    def __init__(self, fail=False):
        self.fail = fail
        self.calls = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, sql, params=None):
        if self.fail:
            raise RuntimeError("simulated database failure")
        self.calls.append((" ".join(sql.split()), params))


class FakeConnection:
    def __init__(self, cursor):
        self.cursor_value = cursor

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def cursor(self):
        return self.cursor_value


class ProviderHealthTests(unittest.TestCase):
    def load_module(self, cursor):
        fake_common = types.ModuleType("common")
        fake_common.conn = lambda: FakeConnection(cursor)
        with patch.dict(sys.modules, {"common": fake_common}):
            sys.modules.pop("collectors.provider_health", None)
            module = importlib.import_module("collectors.provider_health")
        self.addCleanup(lambda: sys.modules.pop("collectors.provider_health", None))
        return module

    def test_persists_bounded_normalized_values_and_redacted_error(self):
        cursor = FakeCursor()
        module = self.load_module(cursor)
        module.record_provider_run(
            "provider" * 30, "failed", -3.5, records_seen=-2,
            records_inserted="4",
            error="request failed https://user:pass@example.org/api?api_key=secret&region=us",
        )
        self.assertEqual(len(cursor.calls), 2)
        self.assertIn("CREATE TABLE IF NOT EXISTS provider_runs", cursor.calls[0][0])
        sql, params = cursor.calls[1]
        self.assertIn("INSERT INTO provider_runs", sql)
        self.assertEqual(params[0], ("provider" * 30)[:120])
        self.assertEqual(params[1:5], ("failed", 0, 0, 4))
        self.assertNotIn("secret", params[5])
        self.assertNotIn("user", params[5])
        self.assertIn("region=us", params[5])
        self.assertLessEqual(len(params[5]), 500)

    def test_rejects_unknown_status_before_database_access(self):
        cursor = FakeCursor()
        module = self.load_module(cursor)
        with self.assertRaises(ValueError):
            module.record_provider_run("x", "unknown", 1)
        self.assertEqual(cursor.calls, [])

    def test_database_errors_propagate(self):
        cursor = FakeCursor(fail=True)
        module = self.load_module(cursor)
        with self.assertRaisesRegex(RuntimeError, "simulated database failure"):
            module.record_provider_run("x", "failed", 1, error="safe")

    def test_invalid_numeric_input_is_not_silently_coerced(self):
        cursor = FakeCursor()
        module = self.load_module(cursor)
        with self.assertRaises((TypeError, ValueError)):
            module.record_provider_run("x", "success", 1, records_seen="not-a-number")
        self.assertEqual(cursor.calls, [])


if __name__ == "__main__":
    unittest.main()
