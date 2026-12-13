"""Tests for the guarded, update-only ClinicalTrials.gov backfill."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from enrich_existing_trials import build_metadata, nct_from_record


class ExistingTrialBackfillTests(unittest.TestCase):
    def test_extracts_nct_id_from_existing_official_url(self):
        self.assertEqual(
            nct_from_record(None, "https://clinicaltrials.gov/study/NCT07964463"),
            "NCT07964463",
        )

    def test_rejects_noncanonical_or_unrelated_ids(self):
        self.assertIsNone(nct_from_record(None, "https://example.com/study/NCT07964463"))
        self.assertIsNone(nct_from_record("NCT123", "https://clinicaltrials.gov/study/NCT07964463"))

    def test_explicit_external_id_takes_precedence(self):
        self.assertEqual(
            nct_from_record("NCT07965464", "https://clinicaltrials.gov/study/NCT07964463"),
            "NCT07965464",
        )

    def test_builds_structured_metadata_from_official_api_payload(self):
        study = {
            "hasResults": False,
            "protocolSection": {
                "identificationModule": {"nctId": "NCT07965464"},
                "statusModule": {
                    "overallStatus": "NOT_YET_RECRUITING",
                    "startDateStruct": {"date": "2026-12-02"},
                    "completionDateStruct": {"date": "2031-12-02"},
                    "primaryCompletionDateStruct": {"date": "2031-08-02"},
                },
                "designModule": {
                    "studyType": "INTERVENTIONAL",
                    "phases": ["PHASE2"],
                    "enrollmentInfo": {"count": 270, "type": "ESTIMATED"},
                },
                "sponsorCollaboratorsModule": {
                    "leadSponsor": {"name": "University Hospital"},
                    "collaborators": [{"name": "Research Institute", "class": "OTHER"}],
                },
                "conditionsModule": {"conditions": ["GVHD"]},
                "armsInterventionsModule": {"interventions": [{"name": "Gecacitinib"}]},
                "contactsLocationsModule": {"locations": [{"country": "France"}]},
                "outcomesModule": {
                    "primaryOutcomes": [{"measure": "Acute GVHD incidence", "timeFrame": "Day 100"}],
                    "secondaryOutcomes": [{"measure": "Overall survival"}],
                },
            },
        }
        result = build_metadata(
            study, "https://clinicaltrials.gov/study/NCT07965464"
        )
        self.assertEqual(result["external_id"], "NCT07965464")
        self.assertEqual(result["trial_status"], "NOT_YET_RECRUITING")
        self.assertEqual(result["study_type"], "INTERVENTIONAL")
        self.assertEqual(result["enrollment_count"], 270)
        self.assertEqual(result["enrollment_type"], "ESTIMATED")
        self.assertEqual(result["start_date"], "2026-12-02")
        self.assertEqual(result["countries"], ["France"])
        self.assertEqual(result["primary_outcomes"][0]["measure"], "Acute GVHD incidence")
        self.assertEqual(result["collaborators"][0]["name"], "Research Institute")
        self.assertFalse(result["results_available"])

    def test_build_metadata_rejects_missing_nct_id(self):
        with self.assertRaises(ValueError):
            build_metadata({"protocolSection": {}}, "https://clinicaltrials.gov/study/unknown")


if __name__ == "__main__":
    unittest.main()
