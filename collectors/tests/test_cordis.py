"""Tests for the CORDIS Data Extraction API collector."""
import io
import json
import sys
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from cordis import _json_records, _project_record


class CordisCollectorTests(unittest.TestCase):
    def setUp(self):
        self.project = {
            "id": "101000001",
            "acronym": "CELL-NET",
            "title": "Advanced cell therapy platform",
            "objective": "Developing next-generation cell therapy manufacturing.",
            "status": "SIGNED",
            "startDate": "2024-01-01",
            "contentUpdateDate": "2026-10-10",
            "ecMaxContribution": 5000000,
            "relations": {
                "associations": [
                    {"contenttype": "organization", "legalName": "Research Institute"},
                    {"contenttype": "programme", "code": "HORIZON"}
                ]
            },
            "categories": []
        }

    def test_maps_relevant_project_to_cited_record(self):
        record = _project_record(self.project)
        self.assertIsNotNone(record)
        self.assertEqual(record["external_id"], "CORDIS:101000001")
        self.assertEqual(
            record["original_url"],
            "https://cordis.europa.eu/project/id/101000001",
        )
        self.assertEqual(record["source_name"], "CORDIS · European Commission")
        self.assertIn("Research Institute", record["summary_en"])
        self.assertIn("source:cordis", record["tags"])

    def test_discovers_gene_therapy_and_genome_editing_projects(self):
        project = dict(self.project)
        project["title"] = "AAV gene therapy and CRISPR genome editing"
        project["objective"] = "Developing an AAV vector platform for gene replacement."
        record = _project_record(project)
        self.assertIsNotNone(record)
        self.assertIn("gene-therapy", record["tags"])
        self.assertIn("tech:aav-vector", record["tags"])
        self.assertIn("tech:crispr", record["tags"])
        self.assertIn("gene-editing", record["tags"])

    def test_rejects_broad_regenerative_or_advanced_therapy_without_direct_cgt_evidence(self):
        for title, objective in (
            ("Regenerative medicine platform", "General tissue regeneration research"),
            ("Advanced therapy medicinal product", "Broad advanced therapy manufacturing without a cell or gene therapy modality"),
            ("Exosome therapy programme", "Extracellular vesicle treatment development"),
        ):
            project = dict(self.project)
            project["title"] = title
            project["objective"] = objective
            self.assertIsNone(_project_record(project), title)

    def test_rejects_unrelated_project(self):
        project = dict(self.project)
        project["title"] = "Quantum computing architecture"
        project["objective"] = "Novel quantum processor research"
        self.assertIsNone(_project_record(project))

    def test_reads_plain_json_records(self):
        raw = json.dumps([self.project]).encode("utf-8")
        self.assertEqual(_json_records(raw), [self.project])

    def test_reads_cordis_zip_with_per_record_json(self):
        inner = io.BytesIO()
        with zipfile.ZipFile(inner, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("project-101000001_en.json", json.dumps(self.project))
            archive.writestr("information/readme.txt", "metadata")
        self.assertEqual(_json_records(inner.getvalue()), [self.project])

    def test_reads_nested_json_zip_layout(self):
        inner = io.BytesIO()
        with zipfile.ZipFile(inner, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("project-101000001_en.json", json.dumps(self.project))
        outer = io.BytesIO()
        with zipfile.ZipFile(outer, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("json.zip", inner.getvalue())
            archive.writestr("information/readme.txt", "metadata")
        self.assertEqual(_json_records(outer.getvalue()), [self.project])


if __name__ == "__main__":
    unittest.main()
