import unittest
from unittest.mock import patch

from collectors import europepmc


class EuropePMCProviderHealthTests(unittest.TestCase):
    def test_article_url_prefers_doi_for_cross_index_identity(self):
        self.assertEqual(
            europepmc.article_url({"pmid": "12345", "doi": "10.5555/cell.2026.01"}),
            "https://doi.org/10.5555/cell.2026.01",
        )

    def test_build_items_classifies_preprints_from_publication_type(self):
        items = europepmc._build_items([
            {
                "title": "Preprint cell therapy study",
                "doi": "10.1234/example-preprint",
                "pubTypeList": {"pubType": ["Preprint"]},
            },
            {
                "title": "Peer-reviewed cell therapy study",
                "doi": "10.1234/example-journal",
                "pubTypeList": {"pubType": ["Journal Article"]},
            },
        ])
        self.assertEqual([item["source_type"] for item in items], ["preprint", "journal"])
        self.assertTrue(all("evidence-tier:research" in item["tags"] for item in items))
        self.assertTrue(all("index-host:europepmc.org" in item["tags"] for item in items))

    def test_records_page_and_merged_ingestion_success(self):
        record = {
            "pmid": "12345",
            "title": "Cell therapy study",
            "firstPublicationDate": "2026-12-01",
            "journalInfo": {"journal": {"title": "Example Journal"}},
        }
        telemetry = []

        def health(provider, status, duration, seen=0, inserted=0, error=None):
            telemetry.append((provider, status, seen, inserted, error))

        with (
            patch.object(
                europepmc, "_request_page",
                return_value={"resultList": {"result": [record]}, "nextCursorMark": "*"},
            ),
            patch.object(europepmc, "record_provider_run", side_effect=health),
            patch.object(europepmc, "save", return_value=1) as save,
        ):
            europepmc.run()

        self.assertEqual(
            [(row[0], row[1]) for row in telemetry],
            [
                ("Europe PMC search page 1", "success"),
                ("Europe PMC merged ingestion", "success"),
            ],
        )
        self.assertEqual(telemetry[0][2], 1)
        self.assertEqual(telemetry[1][2:4], (1, 1))
        self.assertEqual(save.call_args.args[0][0]["original_url"],
                         "https://pubmed.ncbi.nlm.nih.gov/12345/")

    def test_later_page_failure_is_recorded_after_saving_partial_results(self):
        records = [
            {"pmid": str(i), "title": f"Cell therapy study {i}"}
            for i in range(100)
        ]
        telemetry = []

        def request(query, cursor, session=None, sleep=None):
            if cursor == "*":
                return {
                    "resultList": {"result": records},
                    "nextCursorMark": "next-page",
                }
            raise RuntimeError("simulated page failure")

        def health(provider, status, duration, seen=0, inserted=0, error=None):
            telemetry.append((provider, status, seen, inserted, error))

        with (
            patch.object(europepmc, "_request_page", side_effect=request),
            patch.object(europepmc, "record_provider_run", side_effect=health),
            patch.object(europepmc, "save", return_value=100) as save,
        ):
            with self.assertRaisesRegex(RuntimeError, "simulated page failure"):
                europepmc.run()

        self.assertEqual(save.call_count, 1)
        self.assertEqual(
            [(row[0], row[1]) for row in telemetry],
            [
                ("Europe PMC search page 1", "success"),
                ("Europe PMC search page 2", "failed"),
                ("Europe PMC merged ingestion", "failed"),
            ],
        )
        self.assertEqual(telemetry[2][2:4], (100, 100))
        self.assertIn("simulated page failure", telemetry[2][4])


if __name__ == "__main__":
    unittest.main()
