"""Guardrail for the currently known runtime DDL debt.

These assertions intentionally document the four existing runtime CREATE TABLE
sites. They do not approve those sites; when a site is removed as part of a
reviewed migration rollout, update this expectation and add fail-closed tests.
"""
import unittest

from collectors.ddl_scan import classify_findings, scan_collectors


EXPECTED_RUNTIME_DDL = {
    ("collectors/daily_briefing.py", "run", "daily_briefings"),
    ("collectors/health.py", "record", "collector_runs"),
    ("collectors/provider_health.py", "record_provider_run", "provider_runs"),
    ("collectors/source_registry.py", "run", "intelligence_sources"),
}


class RuntimeDdlInventoryTests(unittest.TestCase):
    def test_runtime_ddl_matches_explicitly_tracked_debt(self):
        report = classify_findings(scan_collectors())
        actual = {
            (item["path"], item["function"], item["statement"].lower())
            for item in report["violations"]
        }
        normalized = {
            (path, function, table)
            for path, function, table in EXPECTED_RUNTIME_DDL
        }

        self.assertEqual(
            len(actual),
            len(normalized),
            "Runtime DDL count changed; review every new or removed finding.",
        )
        for path, function, table in normalized:
            matches = [
                item for item in report["violations"]
                if item["path"] == path
                and item["function"] == function
                and table in item["statement"].lower()
            ]
            self.assertEqual(
                len(matches),
                1,
                f"Expected exactly one tracked runtime DDL site for {path}:{function}:{table}",
            )

    def test_no_unreviewed_runtime_ddl_site_exists(self):
        report = classify_findings(scan_collectors())
        actual_keys = {
            (item["path"], item["function"])
            for item in report["violations"]
        }
        expected_keys = {
            (path, function)
            for path, function, _table in EXPECTED_RUNTIME_DDL
        }
        self.assertEqual(actual_keys, expected_keys)


if __name__ == "__main__":
    unittest.main()
