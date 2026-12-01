import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
from trial_monitor import canonical, fingerprint


class TrialFingerprintTests(unittest.TestCase):
    def test_key_order_does_not_change_fingerprint(self):
        self.assertEqual(
            fingerprint({"status": "Recruiting", "phase": "PHASE2"}),
            fingerprint({"phase": "PHASE2", "status": "Recruiting"}),
        )

    def test_field_change_changes_fingerprint(self):
        before = {"status": "Recruiting", "enrollment_count": 40}
        after = {"status": "Active, not recruiting", "enrollment_count": 40}
        self.assertNotEqual(fingerprint(before), fingerprint(after))

    def test_canonical_json_is_stable(self):
        self.assertEqual(canonical({"b": 2, "a": 1}), '{"a":1,"b":2}')


if __name__ == "__main__":
    unittest.main()
