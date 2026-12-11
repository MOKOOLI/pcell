"""Fake-DB contract tests for collector health telemetry."""
import importlib
import sys
import types
import unittest
from unittest.mock import patch


class FakeCursor:
    def __init__(self, fail=False):
        self.fail = fail
        self.statements = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, statement, params=None):
        if self.fail:
            raise RuntimeError(
                "request failed https://alice:password@example.org/?api_key=topsecret"
            )
        self.statements.append((" ".join(statement.split()), params))


class FakeConnection:
    def __init__(self, cursor):
        self.fake_cursor = cursor

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def cursor(self):
        return self.fake_cursor


class HealthWriterTests(unittest.TestCase):
    def load_health_module(self, cursor):
        fake_common = types.ModuleType("common")
        fake_common.conn = lambda: FakeConnection(cursor)
        with patch.dict(sys.modules, {"common": fake_common}):
            sys.modules.pop("collectors.health", None)
            module = importlib.import_module("collectors.health")
        self.addCleanup(lambda: sys.modules.pop("collectors.health", None))
        return module

    def test_success_path_creates_table_then_inserts_sanitized_row(self):
        cursor = FakeCursor()
        module = self.load_health_module(cursor)
        module.record("unit-test", "success", 1.25, "Bearer abc123")
        self.assertEqual(len(cursor.statements), 2)
        self.assertIn("CREATE TABLE IF NOT EXISTS collector_runs", cursor.statements[0][0])
        sql, params = cursor.statements[1]
        self.assertIn("INSERT INTO collector_runs", sql)
        self.assertEqual(params[:3], ("unit-test", "success", 1.25))
        self.assertNotIn("abc123", params[3])
        self.assertIn("[REDACTED]", params[3])

    def test_database_failure_propagates_without_printing_raw_exception(self):
        cursor = FakeCursor(fail=True)
        module = self.load_health_module(cursor)
        with self.assertRaisesRegex(RuntimeError, "request failed"):
            module.record("unit-test", "failed", 0.5, "safe")

    def test_invalid_status_and_numeric_input_fail_before_db_access(self):
        cursor = FakeCursor()
        module = self.load_health_module(cursor)
        with self.assertRaises(ValueError):
            module.record("unit-test", "unknown", 1)
        with self.assertRaises((TypeError, ValueError)):
            module.record("unit-test", "success", "not-a-number")
        self.assertEqual(cursor.statements, [])


if __name__ == "__main__":
    unittest.main()
