"""Deterministic fake-database contract tests for daily briefing generation."""
import datetime
import importlib
import json
import sys
import types
import unittest
from unittest.mock import patch


class FakeCursor:
    def __init__(self, rows=None, fail_on=None):
        self.rows = rows or []
        self.fail_on = fail_on
        self.calls = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, sql, params=None):
        normalized = " ".join(sql.split())
        self.calls.append((normalized, params))
        if self.fail_on and self.fail_on in normalized:
            raise RuntimeError("simulated database failure")

    def fetchall(self):
        return self.rows


class FakeConnection:
    def __init__(self, cursor):
        self.cursor_value = cursor

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def cursor(self):
        return self.cursor_value


class DailyBriefingTests(unittest.TestCase):
    def load_module(self, cursor):
        fake_common = types.ModuleType("common")
        fake_common.conn = lambda: FakeConnection(cursor)
        with patch.dict(sys.modules, {"common": fake_common}):
            sys.modules.pop("collectors.daily_briefing", None)
            module = importlib.import_module("collectors.daily_briefing")
        self.addCleanup(lambda: sys.modules.pop("collectors.daily_briefing", None))
        return module

    def test_serializes_fixed_rows_deterministically_and_upserts(self):
        published = datetime.datetime(2026, 12, 10, 9, 30, tzinfo=datetime.timezone.utc)
        rows = [
            (17, "CAR-T update", "Summary", "https://example.org/story",
             "Example Journal", "clinical_trial", published, "Phase 2",
             "Example Bio", ["high", "regulatory"], 9)
        ]
        cursor = FakeCursor(rows)
        module = self.load_module(cursor)
        module.run()

        self.assertEqual(len(cursor.calls), 3)
        self.assertIn("CREATE TABLE IF NOT EXISTS daily_briefings", cursor.calls[0][0])
        self.assertIn("FROM news_items", cursor.calls[1][0])
        sql, params = cursor.calls[2]
        self.assertIn("INSERT INTO daily_briefings", sql)
        self.assertIn("ON CONFLICT (briefing_date) DO UPDATE", sql)
        self.assertEqual(params[0], 1)
        payload = json.loads(params[1])
        self.assertEqual(payload, [{
            "id": 17, "title": "CAR-T update", "summary": "Summary",
            "url": "https://example.org/story", "source": "Example Journal",
            "category": "clinical_trial", "published_at": "2026-12-10T09:30:00+00:00",
            "phase": "Phase 2", "company": "Example Bio",
            "tags": ["high", "regulatory"], "importance": "high", "score": 9,
        }])
        self.assertEqual(json.dumps(payload, ensure_ascii=False), params[1])

    def test_empty_result_writes_empty_json_array(self):
        cursor = FakeCursor([])
        module = self.load_module(cursor)
        module.run()
        _sql, params = cursor.calls[2]
        self.assertEqual(params, (0, "[]"))

    def test_database_failure_propagates(self):
        cursor = FakeCursor(fail_on="FROM news_items")
        module = self.load_module(cursor)
        with self.assertRaisesRegex(RuntimeError, "simulated database failure"):
            module.run()
        self.assertEqual(len(cursor.calls), 2)


if __name__ == "__main__":
    unittest.main()
