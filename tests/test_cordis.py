import io
import json
import unittest
import zipfile

from collectors.cordis import _json_records, _project_record, _validate_extraction_url


class CordisExtractionTests(unittest.TestCase):
    def test_accepts_signed_official_cordis_s3_url(self):
        value = "https://s3.cordis.europa.eu/det-abc/123/export.zip?X-Amz-Signature=masked"
        self.assertEqual(_validate_extraction_url(value), value)

    def test_rejects_non_cordis_or_unsigned_urls(self):
        for value in (
            "http://s3.cordis.europa.eu/det-abc/123/export.zip?sig=x",
            "https://example.com/det-abc/export.zip?sig=x",
            "https://s3.cordis.europa.eu/det-abc/export.zip",
            "https://user:pass@s3.cordis.europa.eu/det-abc/export.zip?sig=x",
        ):
            with self.subTest(value=value), self.assertRaises(ValueError):
                _validate_extraction_url(value)

    def test_reads_cordis_json_export_inside_zip(self):
        payload = [{"id": "123456", "title": {"en": "CAR-T cell therapy"}, "objective": {"en": "Development of CAR-T cell therapy"}}]
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("projects.json", json.dumps(payload))
        self.assertEqual(_json_records(buffer.getvalue()), payload)

    def test_flattens_direct_cgt_project_to_provenanced_news_record(self):
        project = {
            "id": "123456",
            "acronym": "CART-EU",
            "title": {"en": "Advanced CAR-T cell therapy"},
            "objective": {"en": "Development of engineered CAR-T cells for cancer treatment."},
            "status": "Closed",
            "startDate": "2021-01-01",
            "endDate": "2024-12-31",
            "ecMaxContribution": "2500000",
            "totalCost": "3000000",
            "relations": {"associations": []},
        }
        record = _project_record(project)
        self.assertIsNotNone(record)
        self.assertEqual(record["external_id"], "CORDIS:123456")
        self.assertEqual(record["original_url"], "https://cordis.europa.eu/project/id/123456")
        self.assertEqual(record["source_name"], "CORDIS · European Commission")
        self.assertIn("evidence-tier:primary", record["tags"])
        self.assertIn("source:cordis", record["tags"])

    def test_ignores_projects_without_direct_cell_or_gene_therapy_evidence(self):
        project = {"id": "999", "title": {"en": "General cancer research"}, "objective": {"en": "A broad oncology project."}}
        self.assertIsNone(_project_record(project))


if __name__ == "__main__":
    unittest.main()
