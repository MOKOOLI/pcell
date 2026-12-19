import sys
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
from trial_monitor import canonical, fingerprint
from common import trial_field_changes, should_record_trial_changes


class TrialChangeTaxonomyTests(unittest.TestCase):
    def test_tracked_fields_map_to_stable_explainable_categories(self):
        from trial_monitor import change_category
        expected = {
            "status": "status",
            "enrollment_count": "enrollment",
            "enrollment_type": "enrollment",
            "start_date": "timeline",
            "primary_completion_date_raw": "timeline",
            "primary_outcomes": "outcomes",
            "secondary_outcomes": "outcomes",
            "collaborators": "collaboration",
            "interventions": "interventions",
            "countries": "geography",
            "results_available": "results_availability",
            "phase": "trial_design",
            "study_type": "trial_design",
            "conditions": "trial_design",
            "sponsor": "record_metadata",
            "title": "record_metadata",
        }
        for field, category in expected.items():
            with self.subTest(field=field):
                self.assertEqual(change_category(field), category)

    def test_unknown_fields_fall_back_to_other(self):
        from trial_monitor import change_category
        self.assertEqual(change_category("unrecognized_provider_field"), "other")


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


class TrialFieldChangeTests(unittest.TestCase):
    def test_only_changed_fields_are_emitted(self):
        previous = {
            "title_en": "Trial A",
            "trial_status": "Recruiting",
            "enrollment_count": 40,
            "start_date": date(2025, 1, 1),
            "countries": ["Iran", "Germany"],
        }
        current = {
            "title_en": "Trial A",
            "trial_status": "Active, not recruiting",
            "enrollment_count": 40,
            "start_date": date(2025, 1, 1),
            "countries": ["Germany", "Iran"],
        }
        changes = trial_field_changes(previous, current)
        self.assertEqual([change["field_name"] for change in changes], ["trial_status"])

    def test_newly_populated_and_cleared_fields_are_detected(self):
        previous = {"trial_status": None, "enrollment_count": 40}
        current = {"trial_status": "Recruiting", "enrollment_count": None}
        changes = trial_field_changes(previous, current)
        self.assertEqual(
            changes,
            [
                {"field_name": "trial_status", "old_value": None, "new_value": "Recruiting"},
                {"field_name": "enrollment_count", "old_value": 40, "new_value": None},
            ],
        )

    def test_dates_are_normalized_for_json_storage(self):
        changes = trial_field_changes(
            {"start_date": date(2025, 1, 1)},
            {"start_date": "2025-02-01"},
        )
        self.assertEqual(changes[0]["old_value"], "2025-01-01")
        self.assertEqual(changes[0]["new_value"], "2025-02-01")

    def test_changes_are_recorded_only_for_existing_rows_that_will_be_updated(self):
        self.assertTrue(should_record_trial_changes(True, True))
        self.assertFalse(should_record_trial_changes(False, True))
        self.assertFalse(should_record_trial_changes(True, False))




class StructuredSnapshotContractTests(unittest.TestCase):
    def test_legacy_snapshot_is_upgraded_without_claiming_a_trial_change(self):
        from trial_monitor import FIELDS, needs_baseline_upgrade
        legacy = {field: None for field in FIELDS if field not in {
            "primary_completion_date", "primary_completion_date_raw",
            "primary_outcomes", "secondary_outcomes", "collaborators",
        }}
        self.assertTrue(needs_baseline_upgrade(legacy))
        complete = {field: None for field in FIELDS}
        self.assertFalse(needs_baseline_upgrade(complete))

    def test_structured_outcome_and_collaborator_changes_are_tracked(self):
        from trial_monitor import changed_fields
        previous = {
            "primary_outcomes": [{"measure": "Overall response"}],
            "secondary_outcomes": [],
            "collaborators": [{"name": "Institute A", "class": "OTHER"}],
        }
        current = {
            "primary_outcomes": [{"measure": "Overall survival"}],
            "secondary_outcomes": [],
            "collaborators": [{"name": "Institute B", "class": "OTHER"}],
        }
        self.assertEqual(
            changed_fields(previous, current),
            ["primary_outcomes", "collaborators"],
        )

    def test_identical_structured_snapshots_do_not_emit_changes(self):
        from trial_monitor import changed_fields
        snapshot = {
            "enrollment_type": "ACTUAL",
            "primary_completion_date_raw": "2026-01",
            "primary_outcomes": [{"measure": "Overall survival", "timeFrame": "24 months"}],
            "secondary_outcomes": [],
            "collaborators": [{"name": "Institute A", "class": "OTHER"}],
        }
        self.assertEqual(changed_fields(snapshot, dict(snapshot)), [])


if __name__ == "__main__":
    unittest.main()
