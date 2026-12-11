"""Exercise collector modules as top-level imports, matching workflow cwd=collectors."""
import importlib
import pathlib
import sys
import types
import unittest
from unittest.mock import patch


class CollectorDirectImportTests(unittest.TestCase):
    def test_diagnostic_writers_import_from_collectors_working_directory(self):
        collectors_dir = str(pathlib.Path(__file__).resolve().parents[1] / "collectors")
        fake_common = types.ModuleType("common")
        fake_common.conn = lambda: None
        fake_feedparser = types.ModuleType("feedparser")
        fake_requests = types.ModuleType("requests")

        modules = ("health", "provider_health", "source_registry")
        with patch.dict(sys.modules, {
            "common": fake_common,
            "feedparser": fake_feedparser,
            "requests": fake_requests,
        }):
            sys.path.insert(0, collectors_dir)
            try:
                for name in modules:
                    sys.modules.pop(name, None)
                    imported = importlib.import_module(name)
                    self.assertTrue(callable(imported.sanitize_error))
            finally:
                for name in modules:
                    sys.modules.pop(name, None)
                sys.path.remove(collectors_dir)


if __name__ == "__main__":
    unittest.main()
