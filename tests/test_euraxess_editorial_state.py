"""Regression contract for source refreshes of editorially reviewed opportunities."""

from pathlib import Path
import unittest


class EuraxessEditorialStateTests(unittest.TestCase):
    def test_source_refresh_only_updates_pending_review_rows(self):
        source = (
            Path(__file__).resolve().parents[1]
            / "collectors"
            / "euraxess_jobs.py"
        ).read_text(encoding="utf-8")
        upsert = source.split("def _upsert_opportunities", 1)[1].split(
            "def _fetch_feed", 1
        )[0]

        self.assertIn(
            "WHERE pcell_opportunities.status = 'pending_review'", upsert
        )
        self.assertNotIn("status='pending_review', verified_at=NULL", upsert)

    def test_new_source_records_enter_editorial_review(self):
        source = (
            Path(__file__).resolve().parents[1]
            / "collectors"
            / "euraxess_jobs.py"
        ).read_text(encoding="utf-8")
        upsert = source.split("def _upsert_opportunities", 1)[1].split(
            "def _fetch_feed", 1
        )[0]

        self.assertIn("'pending_review'", upsert)


if __name__ == "__main__":
    unittest.main()
