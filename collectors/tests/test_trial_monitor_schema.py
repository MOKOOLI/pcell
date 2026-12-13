"""Tests for backward-compatible trial snapshot schema upgrades."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from trial_monitor import FIELDS, needs_baseline_upgrade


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


if __name__ == "__main__":
    unittest.main()
