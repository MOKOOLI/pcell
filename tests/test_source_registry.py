"""Source registry behavior tests using fake HTTP and database clients."""
import contextlib
import importlib
import io
import sys
import types
import unittest
from unittest.mock import patch


class FakeCursor:
    def __init__(self):
        self.calls = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, sql, params=None):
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


class SourceRegistryTests(unittest.TestCase):
    def test_probe_exception_is_redacted_before_database_and_console(self):
        cursor = FakeCursor()
        fake_common = types.ModuleType("common")
        fake_common.conn = lambda: FakeConnection(cursor)
        fake_feedparser = types.ModuleType("feedparser")
        fake_feedparser.parse = lambda _content: types.SimpleNamespace(entries=[], bozo=False)
        fake_requests = types.ModuleType("requests")

        def get(*_args, **_kwargs):
            raise RuntimeError(
                "request failed https://alice:password@example.org/feed"
                "?api_key=topsecret&region=us"
            )

        fake_requests.get = get
        with patch.dict(sys.modules, {
            "common": fake_common,
            "feedparser": fake_feedparser,
            "requests": fake_requests,
        }):
            sys.modules.pop("collectors.source_registry", None)
            module = importlib.import_module("collectors.source_registry")
        self.addCleanup(lambda: sys.modules.pop("collectors.source_registry", None))
        module.SOURCES = [{
            "key": "unit-source", "name": "Unit Source", "country": "Global",
            "language": "en", "kind": "test", "url": "https://example.org/feed",
            "mode": "http",
        }]
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            module.run()

        persisted_errors = [
            params[4] for _sql, params in cursor.calls
            if "UPDATE intelligence_sources" in _sql and params and len(params) > 4
        ]
        # The update statement binds (state, state, status, entries, error, key).
        self.assertEqual(len(persisted_errors), 1)
        for secret in ("alice", "password", "topsecret"):
            self.assertNotIn(secret, persisted_errors[0])
            self.assertNotIn(secret, output.getvalue())
        self.assertIn("region=us", persisted_errors[0])
        self.assertIn("RuntimeError", persisted_errors[0])


if __name__ == "__main__":
    unittest.main()
