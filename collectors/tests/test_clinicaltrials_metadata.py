"""Unit tests for structured ClinicalTrials.gov metadata extraction."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from clinicaltrials import extract_outcomes, extract_collaborators, extract_last_update_date, collaborator_entity_candidates
from common import trial_field_changes


class ClinicalTrialMetadataTests(unittest.TestCase):
    def test_primary_and_secondary_outcomes_keep_registry_fields(self):
        source = {
            "primaryOutcomes": [
                {"measure": "Overall response rate",
                 "description": "Defined by RECIST", "timeFrame": "12 months"},
                {"description": "Missing measure is ignored"},
            ],
            "secondaryOutcomes": [
                {"measure": "Progression-free survival", "timeFrame": "24 months"}
            ],
        }
        self.assertEqual(
            extract_outcomes(source, "primaryOutcomes"),
            [{"measure": "Overall response rate",
              "description": "Defined by RECIST", "timeFrame": "12 months"}],
        )
        self.assertEqual(
            extract_outcomes(source, "secondaryOutcomes"),
            [{"measure": "Progression-free survival", "timeFrame": "24 months"}],
        )

    def test_outcomes_follow_the_official_protocol_outcome_schema(self):
        # Official OutcomesModule Outcome fields: measure, description, timeFrame.
        source = {"primaryOutcomes": [{
            "measure": "Overall survival", "description": "Defined in protocol",
            "timeFrame": "24 months", "type": "not-in-this-schema",
            "population": "not-in-this-schema",
        }]}
        self.assertEqual(
            extract_outcomes(source, "primaryOutcomes"),
            [{"measure": "Overall survival", "description": "Defined in protocol",
              "timeFrame": "24 months"}],
        )

    def test_outcomes_are_bounded_and_cleaned(self):
        source = {"primaryOutcomes": [
            {"measure": "  <b>Response</b>   rate  ", "description": "x" * 4000}
            for _ in range(150)
        ]}
        values = extract_outcomes(source, "primaryOutcomes")
        self.assertEqual(len(values), 100)
        self.assertEqual(values[0]["measure"], "Response rate")
        self.assertEqual(len(values[0]["description"]), 3000)

    def test_last_update_date_uses_official_v2_field_name(self):
        self.assertEqual(
            extract_last_update_date({"lastUpdatePostDateStruct": {"date": "2026-12-12"}}),
            "2026-12-12",
        )
        self.assertIsNone(
            extract_last_update_date({"studyLastUpdatePostDateStruct": {"date": "2026-12-12"}})
        )

    def test_collaborators_are_deduplicated_and_keep_class(self):
        source = {"collaborators": [
            {"name": "Institute A", "class": "OTHER"},
            {"name": " institute a ", "class": "OTHER"},
            {"name": "Company B", "class": "INDUSTRY"},
            {"name": ""},
        ]}
        self.assertEqual(
            extract_collaborators(source),
            [{"name": "Institute A", "class": "OTHER"},
             {"name": "Company B", "class": "INDUSTRY"}],
        )

    def test_empty_optional_json_fields_do_not_emit_false_deletion_events(self):
        previous = {"primary_outcomes": [{"measure": "Response"}],
                    "secondary_outcomes": [], "collaborators": [{"name": "Institute A"}]}
        item = {"primary_outcomes": [], "secondary_outcomes": [],
                "collaborators": []}
        changes = trial_field_changes(previous, item)
        self.assertEqual(changes, [])

    def test_structured_json_arrays_compare_deterministically(self):
        previous = {"primary_outcomes": [
            {"measure": "A", "description": "first"},
            {"measure": "B", "description": "second"},
        ]}
        reordered = {"primary_outcomes": [
            {"measure": "B", "description": "second"},
            {"measure": "A", "description": "first"},
        ]}
        self.assertEqual(trial_field_changes(previous, reordered), [])

    def test_changed_nonempty_outcomes_are_recorded(self):
        previous = {"primary_outcomes": [{"measure": "Response"}]}
        item = {"primary_outcomes": [{"measure": "Survival"}]}
        changes = trial_field_changes(previous, item)
        self.assertEqual([change["field_name"] for change in changes], ["primary_outcomes"])

    def test_non_string_registry_values_are_ignored_safely(self):
        self.assertEqual(
            extract_outcomes({"primaryOutcomes": [
                {"measure": 123, "description": ["unexpected"]},
                {"measure": "Valid measure", "description": 42},
            ]}, "primaryOutcomes"),
            [{"measure": "Valid measure"}],
        )
        self.assertEqual(
            extract_collaborators({"collaborators": [{"name": 123, "class": []}]}),
            [],
        )


    def test_collaborator_candidates_are_deterministic_and_keep_registry_provenance(self):
        collaborators = [
            {"name": "  Example   Research Institute ", "class": "OTHER"},
            {"name": "example research institute", "class": "OTHER"},
            {"name": "Example BioTherapeutics, Inc.", "class": "INDUSTRY"},
        ]
        first = collaborator_entity_candidates("NCT01234567", collaborators)
        second = collaborator_entity_candidates("nct01234567", collaborators)
        self.assertEqual(first, second)
        self.assertEqual(len(first), 2)
        self.assertEqual(first[0]["canonical_name_candidate"], "Example Research Institute")
        self.assertEqual(first[0]["source_record_id"], "NCT01234567")
        self.assertEqual(first[0]["evidence_field"], "sponsorCollaboratorsModule.collaborators")
        self.assertEqual(first[0]["confidence"], "registry_named_collaborator")
        self.assertEqual(first[0]["review_status"], "unresolved")
        self.assertEqual(first[1]["registry_class"], "INDUSTRY")
        self.assertTrue(first[0]["entity_key"].startswith("org_candidate_"))

    def test_collaborator_candidates_do_not_strip_legal_suffixes_or_merge_similar_names(self):
        candidates = collaborator_entity_candidates("NCT00000001", [
            {"name": "Acme Therapeutics, Inc.", "class": "INDUSTRY"},
            {"name": "Acme Therapeutics Ltd.", "class": "INDUSTRY"},
        ])
        self.assertEqual(len(candidates), 2)
        self.assertNotEqual(candidates[0]["entity_key"], candidates[1]["entity_key"])
        self.assertIn("inc", candidates[0]["match_key"])
        self.assertIn("ltd", candidates[1]["match_key"])

    def test_collaborator_candidates_reject_invalid_ids_and_malformed_rows(self):
        self.assertEqual(collaborator_entity_candidates("not-an-nct", [{"name": "Institute"}]), [])
        self.assertEqual(collaborator_entity_candidates("NCT00000001", None), [])
        self.assertEqual(
            collaborator_entity_candidates("NCT00000001", [
                None, {"name": 123}, {"name": "  "}, {"name": "AB"}
            ]),
            [],
        )

    def test_missing_or_malformed_modules_return_empty_lists(self):
        self.assertEqual(extract_outcomes(None, "primaryOutcomes"), [])
        self.assertEqual(extract_collaborators(None), [])
        self.assertEqual(extract_collaborators({"collaborators": "invalid"}), [])


if __name__ == "__main__":
    unittest.main()
