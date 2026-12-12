"""Unit tests for structured ClinicalTrials.gov metadata extraction."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from clinicaltrials import extract_outcomes, extract_collaborators


class ClinicalTrialMetadataTests(unittest.TestCase):
    def test_primary_and_secondary_outcomes_keep_registry_fields(self):
        source = {
            "primaryOutcomes": [
                {"measure": "Overall response rate", "type": "Primary",
                 "description": "Defined by RECIST", "timeFrame": "12 months",
                 "population": "All randomized participants"},
                {"description": "Missing measure is ignored"},
            ],
            "secondaryOutcomes": [
                {"measure": "Progression-free survival", "timeFrame": "24 months"}
            ],
        }
        self.assertEqual(
            extract_outcomes(source, "primaryOutcomes"),
            [{"measure": "Overall response rate", "type": "Primary",
              "description": "Defined by RECIST", "timeFrame": "12 months",
              "population": "All randomized participants"}],
        )
        self.assertEqual(
            extract_outcomes(source, "secondaryOutcomes"),
            [{"measure": "Progression-free survival", "timeFrame": "24 months"}],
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

    def test_missing_or_malformed_modules_return_empty_lists(self):
        self.assertEqual(extract_outcomes(None, "primaryOutcomes"), [])
        self.assertEqual(extract_collaborators(None), [])
        self.assertEqual(extract_collaborators({"collaborators": "invalid"}), [])


if __name__ == "__main__":
    unittest.main()
