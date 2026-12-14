import unittest
from datetime import datetime, timezone, timedelta

from collectors.daily_briefing import rank_briefing_record


class DailyBriefingTests(unittest.TestCase):
    def record(self, **overrides):
        base = {
            "id": 1,
            "title_en": "Phase 2 CAR-T trial reports primary endpoint results",
            "summary_en": "The company reported topline results from a CAR-T clinical study.",
            "original_url": "https://clinicaltrials.gov/study/NCT00000001",
            "source_name": "ClinicalTrials.gov",
            "source_type": "clinical_trial",
            "published_at": datetime.now(timezone.utc) - timedelta(hours=4),
            "trial_phase": "Phase 2",
            "company": "Example Therapeutics",
            "tags": ["tech:CAR-T"],
        }
        base.update(overrides)
        return base

    def test_includes_recent_cgt_record_with_provenance(self):
        item = rank_briefing_record(self.record())
        self.assertIsNotNone(item)
        self.assertIn("CAR-T", item["technologies"])
        self.assertIn("clinical-readout", item["event_types"])
        self.assertEqual(item["evidence_tier"], "primary")
        self.assertIn("not independent claim verification", item["evidence_note"])

    def test_excludes_undated_records(self):
        self.assertIsNone(rank_briefing_record(self.record(published_at=None)))

    def test_excludes_records_without_source_url(self):
        self.assertIsNone(rank_briefing_record(self.record(original_url="")))

    def test_excludes_unrelated_cell_mentions(self):
        self.assertIsNone(rank_briefing_record(
            self.record(title_en="New mobile cell phone network launches",
                        summary_en="Telecom infrastructure expansion",
                        tags=[])
        ))

    def test_financing_and_safety_events_are_tagged_not_verified(self):
        item = rank_briefing_record(self.record(
            title_en="CAR-T company announces Series B financing after safety review",
            summary_en="The announcement describes financing and a safety signal.",
            tags=["tech:CAR-T"],
        ))
        self.assertIsNotNone(item)
        self.assertIn("financing-or-ma", item["event_types"])
        self.assertIn("safety-signal", item["event_types"])


if __name__ == "__main__":
    unittest.main()
