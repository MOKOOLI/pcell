"""Tests for backward-compatible trial snapshot schema upgrades."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from trial_monitor import FIELDS, changed_fields, needs_baseline_upgrade


class TrialMonitorSchemaTests(unittest.TestCase):
    def test_missing_legacy_snapshot_requires_baseline(self):
        self.assertTrue(needs_baseline_upgrade(None))

    def test_snapshot_missing_new_fields_requires_baseline(self):
        previous = {field: None for field in FIELDS if field not in {
            "primary_outcomes", "secondary_outcomes", "collaborators"
        }}
        self.assertTrue(needs_baseline_upgrade(previous))

    def test_current_snapshot_does_not_require_baseline(self):
        self.assertFalse(needs_baseline_upgrade({field: None for field in FIELDS}))

    def test_changed_fields_returns_only_different_tracked_values(self):
        previous = {field: None for field in FIELDS}
        current = dict(previous)
        current["status"] = "RECRUITING"
        current["enrollment_count"] = 120
        self.assertEqual(changed_fields(previous, current), ["status", "enrollment_count"])

    def test_changed_fields_ignores_unchanged_values(self):
        snapshot = {field: None for field in FIELDS}
        self.assertEqual(changed_fields(snapshot, dict(snapshot)), [])


if __name__ == "__main__":
    unittest.main()
