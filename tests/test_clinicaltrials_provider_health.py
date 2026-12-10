import unittest
from unittest.mock import patch

from collectors import clinicaltrials


class ClinicalTrialsProviderHealthTests(unittest.TestCase):
    def test_partial_provider_failure_is_recorded_and_reported(self):
        study = {
            "protocolSection": {
                "identificationModule": {"nctId": "NCT00000001", "briefTitle": "Unrelated study"}
            }
        }
        telemetry = []

        def fetch_side_effect(location=None):
            if location == "Iran":
                raise RuntimeError("simulated Iran endpoint failure")
            return iter([study])

        def record_side_effect(provider, status, duration, seen, inserted, error=None):
            telemetry.append((provider, status, seen, inserted, error))

        with (
            patch.object(clinicaltrials, "fetch_studies", side_effect=fetch_side_effect),
            patch.object(clinicaltrials, "record_provider_run", side_effect=record_side_effect),
            patch.object(clinicaltrials, "save", return_value=0),
        ):
            with self.assertRaisesRegex(RuntimeError, "partial provider failure"):
                clinicaltrials.run()

        self.assertEqual(
            [(row[0], row[1]) for row in telemetry],
            [
                ("ClinicalTrials.gov global search", "success"),
                ("ClinicalTrials.gov Iran location search", "failed"),
                ("ClinicalTrials.gov merged ingestion", "failed"),
            ],
        )
        self.assertEqual(telemetry[0][2], 1)
        self.assertIn("simulated Iran endpoint failure", telemetry[1][4])
        self.assertIn("simulated Iran endpoint failure", telemetry[2][4])

    def test_both_provider_queries_successfully_record_merged_ingestion(self):
        study = {
            "protocolSection": {
                "identificationModule": {"nctId": "NCT00000002", "briefTitle": "Unrelated study"}
            }
        }
        telemetry = []

        def fetch_side_effect(location=None):
            return iter([study] if location is None else [])

        def record_side_effect(provider, status, duration, seen, inserted, error=None):
            telemetry.append((provider, status, seen, inserted, error))

        with (
            patch.object(clinicaltrials, "fetch_studies", side_effect=fetch_side_effect),
            patch.object(clinicaltrials, "record_provider_run", side_effect=record_side_effect),
            patch.object(clinicaltrials, "save", return_value=1),
        ):
            clinicaltrials.run()

        self.assertEqual(telemetry[-1][0], "ClinicalTrials.gov merged ingestion")
        self.assertEqual(telemetry[-1][1:4], ("success", 1, 1))


if __name__ == "__main__":
    unittest.main()
