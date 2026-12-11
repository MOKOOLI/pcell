"""Characterization tests for the health writer's current DB contract.

These tests intentionally describe current behavior, including the known
fail-open error handling. They are not approval of runtime DDL or swallowed
persistence errors. Replace them with fail-closed/no-DDL tests only alongside
a reviewed migration and scheduler-observability change.
"""
import contextlib
import importlib
import io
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
            raise RuntimeError("simulated missing collector_runs relation")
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


class HealthWriterCharacterizationTests(unittest.TestCase):
    def load_health_module(self, fake_conn):
        fake_common = types.ModuleType("common")
        fake_common.conn = fake_conn
        with patch.dict(sys.modules, {"common": fake_common}):
            sys.modules.pop("collectors.health", None)
            module = importlib.import_module("collectors.health")
        self.addCleanup(lambda: sys.modules.pop("collectors.health", None))
        return module

    def test_success_path_currently_creates_table_then_inserts_row(self):
        cursor = FakeCursor()
        module = self.load_health_module(lambda: FakeConnection(cursor))

        module.record("unit-test", "success", 1.25)

        sql = [statement for statement, _params in cursor.statements]
        self.assertEqual(len(sql), 2)
        self.assertIn("CREATE TABLE IF NOT EXISTS collector_runs", sql[0])
        self.assertIn("INSERT INTO collector_runs", sql[1])

    def test_database_failure_is_currently_logged_and_swallowed(self):
        cursor = FakeCursor(fail=True)
        module = self.load_health_module(lambda: FakeConnection(cursor))
        output = io.StringIO()

        with contextlib.redirect_stdout(output):
            # Current implementation catches persistence errors; this test
            # records that known behavior until a separate behavior change.
            module.record("unit-test", "failed", 0.5, "simulated error")

        self.assertIn("RuntimeError", output.getvalue())
        self.assertIn("could not persist unit-test status", output.getvalue())


if __name__ == "__main__":
    unittest.main()
