import unittest

from collectors.entity_key_audit import (
    COLLECTOR_SAMPLE_LIMIT,
    build_entity_key_audit,
    legacy_entity_key,
)


class EntityKeyAuditTests(unittest.TestCase):
    def test_legacy_collision_is_reported_without_automatic_split(self):
        prefix = "A" * 190
        records = [
            {"id": 11, "source_type": "company", "company": prefix + " company one"},
            {"id": 12, "source_type": "company", "company": prefix + " company two"},
        ]
        old_key = legacy_entity_key("organization", prefix + " company one")
        report = build_entity_key_audit(
            records,
            [{"entity_key": old_key, "canonical_name": prefix + " company two"}],
            {old_key: 7},
            {old_key: {"pending_review": 1, "accepted": 2, "rejected": 3}},
        )
        self.assertEqual(report["mode"], "dry_run_read_only")
        self.assertEqual(report["collector_sample_limit"], COLLECTOR_SAMPLE_LIMIT)
        self.assertEqual(report["candidate_legacy_keys"], 1)
        finding = report["ambiguous_legacy_keys"][0]
        self.assertEqual(finding["legacy_key"], old_key)
        self.assertEqual(finding["source_name_count"], 2)
        self.assertEqual(finding["proposed_key_count"], 2)
        self.assertEqual(finding["existing_link_count"], 7)
        self.assertEqual(finding["alias_review_count"], 6)
        self.assertEqual(
            finding["alias_review_counts"],
            {"pending_review": 1, "accepted": 2, "rejected": 3},
        )
        self.assertTrue(finding["requires_human_review"])
        self.assertFalse(finding["automatic_split_allowed"])

    def test_same_source_name_is_not_reported_as_collision(self):
        records = [
            {"id": 21, "source_type": "company", "company": "Example Cell Ltd"},
            {"id": 22, "source_type": "company", "company": "Example Cell Ltd"},
        ]
        report = build_entity_key_audit(records, [], {}, {})
        self.assertEqual(report["candidate_legacy_keys"], 0)

    def test_distinct_spellings_with_same_normalized_key_are_not_collision(self):
        records = [
            {"id": 31, "source_type": "company", "company": "Example Cell Ltd"},
            {"id": 32, "source_type": "company", "company": " example   cell ltd "},
        ]
        report = build_entity_key_audit(records, [], {}, {})
        self.assertEqual(report["candidate_legacy_keys"], 0)

    def test_legacy_key_reproduces_old_prefix_truncation_exactly(self):
        value = "Z" * 250
        self.assertEqual(
            legacy_entity_key("organization", value),
            "organization:" + ("z" * 180),
        )

    def test_legacy_key_keeps_entity_type_namespace(self):
        self.assertEqual(
            legacy_entity_key("trial", "NCT01234567"),
            "trial:nct01234567",
        )


if __name__ == "__main__":
    unittest.main()
