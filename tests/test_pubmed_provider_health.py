import unittest
import xml.etree.ElementTree as ET
from types import SimpleNamespace
from unittest.mock import patch

from collectors import pubmed


class PubMedProviderHealthTests(unittest.TestCase):
    def test_classifies_preprints_from_publication_type_metadata(self):
        preprint = ET.fromstring(
            "<PubmedArticle><MedlineCitation><Article>"
            "<PublicationTypeList><PublicationType>Preprint</PublicationType>"
            "</PublicationTypeList></Article></MedlineCitation></PubmedArticle>"
        )
        journal = ET.fromstring(
            "<PubmedArticle><MedlineCitation><Article>"
            "<PublicationTypeList><PublicationType>Journal Article</PublicationType>"
            "</PublicationTypeList></Article></MedlineCitation></PubmedArticle>"
        )
        self.assertEqual(pubmed.article_source_type(preprint), "preprint")
        self.assertEqual(pubmed.article_source_type(journal), "journal")

    def test_records_search_fetch_and_merged_ingestion(self):
        xml = """<PubmedArticleSet><PubmedArticle><MedlineCitation>
            <PMID>12345</PMID><Article><ArticleTitle>Cell therapy study</ArticleTitle><PublicationTypeList><PublicationType>Preprint</PublicationType></PublicationTypeList></Article>
            </MedlineCitation><PubmedData><ArticleIdList><ArticleId IdType="doi">10.5555/cell.2026.01</ArticleId></ArticleIdList></PubmedData></PubmedArticle></PubmedArticleSet>"""
        responses = [
            SimpleNamespace(json=lambda: {"esearchresult": {"idlist": ["12345"]}}),
            SimpleNamespace(text=xml),
        ]
        telemetry = []

        def record(provider, status, duration, seen=0, inserted=0, error=None):
            telemetry.append((provider, status, seen, inserted, error))

        with (
            patch.object(pubmed, "get", side_effect=responses),
            patch.object(pubmed, "record_provider_run", side_effect=record),
            patch.object(pubmed, "save", return_value=1) as save,
        ):
            pubmed.run()

        self.assertEqual(
            [(row[0], row[1]) for row in telemetry],
            [
                ("PubMed ESearch", "success"),
                ("PubMed EFetch", "success"),
                ("PubMed merged ingestion", "success"),
            ],
        )
        self.assertEqual(telemetry[0][2], 1)
        self.assertEqual(telemetry[1][2], 1)
        self.assertEqual(telemetry[2][2:4], (1, 1))
        self.assertEqual(save.call_args.args[0][0]["source_type"], "preprint")
        self.assertIn("evidence-tier:research", save.call_args.args[0][0]["tags"])
        self.assertIn("index-host:pubmed.ncbi.nlm.nih.gov", save.call_args.args[0][0]["tags"])
        self.assertEqual(save.call_args.args[0][0]["original_url"], "https://doi.org/10.5555/cell.2026.01")

    def test_search_failure_is_recorded_and_reraised(self):
        telemetry = []

        def record(provider, status, duration, seen=0, inserted=0, error=None):
            telemetry.append((provider, status, error))

        with (
            patch.object(pubmed, "get", side_effect=RuntimeError("simulated ESearch failure")),
            patch.object(pubmed, "record_provider_run", side_effect=record),
        ):
            with self.assertRaisesRegex(RuntimeError, "simulated ESearch failure"):
                pubmed.run()

        self.assertEqual(
            [(row[0], row[1]) for row in telemetry],
            [
                ("PubMed ESearch", "failed"),
                ("PubMed merged ingestion", "failed"),
            ],
        )
        self.assertIn("simulated ESearch failure", telemetry[0][2])
        self.assertIn("simulated ESearch failure", telemetry[1][2])


if __name__ == "__main__":
    unittest.main()
