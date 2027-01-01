"""Tests for the CORDIS Data Extraction API collector."""
import io
import json
import os
import sys
import tempfile
import unittest
import zipfile
from unittest.mock import patch

import requests
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from cordis import _get_json, _json_records, _project_record, _read_local_extraction, run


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


    def test_successful_import_records_provider_health(self):
        raw = json.dumps([self.project]).encode("utf-8")
        with patch.dict(os.environ, {"CORDIS_EXTRACTION_FILE": "fixture.zip"}, clear=True), \
             patch("cordis._read_local_extraction", return_value=(raw, "a" * 64)), \
             patch("cordis.save", return_value=1), \
             patch("cordis.record_provider_run") as telemetry:
            self.assertEqual(run(), 1)
        args = telemetry.call_args.args
        self.assertEqual(args[0], "CORDIS")
        self.assertEqual(args[1], "success")
        self.assertEqual(args[3], 1)
        self.assertEqual(args[4], 1)

    def test_failed_import_records_provider_failure_without_masking_error(self):
        with patch.dict(os.environ, {"CORDIS_EXTRACTION_FILE": "fixture.zip"}, clear=True), \
             patch("cordis._read_local_extraction", side_effect=ValueError("invalid archive")), \
             patch("cordis.record_provider_run") as telemetry:
            with self.assertRaisesRegex(RuntimeError, "ValueError: invalid archive"):
                run()
        args = telemetry.call_args.args
        self.assertEqual(args[0], "CORDIS")
        self.assertEqual(args[1], "failed")
        self.assertIn("ValueError", args[5])
        self.assertIn("invalid archive", args[5])
        self.assertNotIn("CORDIS extraction/import failed", args[5])

    def test_failed_download_records_useful_error_without_leaking_signed_url_or_api_key(self):
        signed_url = "https://s3.cordis.europa.eu/det-private/export.zip?X-Amz-Signature=private-signature"
        api_key = "private-api-key"

        class Session:
            def get(self, url, **kwargs):
                raise requests.ConnectionError("download failed for " + url + " using " + api_key)

        with patch.dict(os.environ, {
            "CORDIS_EXTRACTION_URL": signed_url,
            "CORDIS_API_KEY": api_key,
        }, clear=True), patch("cordis._validate_extraction_url", return_value=signed_url), \
             patch("cordis._record_health") as health:
            with self.assertRaises(RuntimeError) as raised:
                run(session=Session())

        self.assertIn("ConnectionError", str(raised.exception))
        self.assertIn("[REDACTED_SIGNED_URL]", str(raised.exception))
        self.assertNotIn(api_key, str(raised.exception))
        self.assertNotIn(signed_url, str(raised.exception))
        diagnostic = health.call_args.kwargs["error"]
        self.assertIn("ConnectionError", diagnostic)
        self.assertIn("download failed", diagnostic)
        self.assertNotIn(api_key, diagnostic)
        self.assertNotIn(signed_url, diagnostic)
        self.assertIn("[REDACTED_SIGNED_URL]", diagnostic)

    def test_missing_credentials_skip_without_false_success(self):
        with patch.dict(os.environ, {}, clear=True), \
             patch("cordis.record_provider_run") as telemetry:
            self.assertIsNone(run())
        telemetry.assert_not_called()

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
            ("Advanced therapy medicinal product", "Broad advanced therapy manufacturing with no defined therapeutic modality"),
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

    def test_reads_local_archive_inside_repository_and_returns_sha256(self):
        repository_root = Path(__file__).resolve().parents[2]
        with tempfile.TemporaryDirectory(dir=repository_root) as directory:
            archive_path = Path(directory) / "cordis.zip"
            raw = json.dumps([self.project]).encode("utf-8")
            archive_path.write_bytes(raw)
            loaded, digest = _read_local_extraction(str(archive_path))
            self.assertEqual(loaded, raw)
            self.assertEqual(len(digest), 64)

    def test_rejects_local_archive_outside_repository(self):
        with tempfile.TemporaryDirectory() as directory:
            archive_path = Path(directory) / "outside.zip"
            archive_path.write_bytes(b"not-a-real-export")
            with self.assertRaises(ValueError):
                _read_local_extraction(str(archive_path))

    def test_reads_nested_json_zip_layout(self):
        inner = io.BytesIO()
        with zipfile.ZipFile(inner, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("project-101000001_en.json", json.dumps(self.project))
        outer = io.BytesIO()
        with zipfile.ZipFile(outer, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("json.zip", inner.getvalue())
            archive.writestr("information/readme.txt", "metadata")
        self.assertEqual(_json_records(outer.getvalue()), [self.project])

    def test_http_200_string_true_status_is_accepted(self):
        class Response:
            status_code = 200
            headers = {"Content-Type": "application/json"}
            text = '{"status": "true", "payload": {"taskID": 191120555}}'

            def raise_for_status(self):
                return None

            def json(self):
                return {"status": "true", "payload": {"taskID": 191120555}}

        class Session:
            def get(self, *args, **kwargs):
                return Response()

        self.assertEqual(
            _get_json(Session(), "https://cordis.europa.eu/api/test", {"key": "test-key"}),
            {"taskID": 191120555},
        )

    def test_http_200_string_false_status_is_rejected(self):
        class Response:
            status_code = 200
            headers = {"Content-Type": "application/json"}
            text = '{"status": "false", "payload": {"message": "request rejected"}}'

            def raise_for_status(self):
                return None

            def json(self):
                return {"status": "false", "payload": {"message": "request rejected"}}

        class Session:
            def get(self, *args, **kwargs):
                return Response()

        with self.assertRaisesRegex(RuntimeError, "status='false'"):
            _get_json(Session(), "https://cordis.europa.eu/api/test", {"key": "test-key"})

    def test_api_error_is_actionable_and_redacts_api_key(self):
        class Response:
            status_code = 403
            headers = {"Content-Type": "application/json"}

            def raise_for_status(self):
                return None

            def json(self):
                return {"status": False, "payload": {"message": "Invalid key secret-token"}}

        class Session:
            def get(self, *args, **kwargs):
                return Response()

        with self.assertRaises(RuntimeError) as context:
            _get_json(Session(), "https://cordis.europa.eu/api/test", {"key": "secret-token"})
        self.assertIn("HTTP 403", str(context.exception))
        self.assertIn("Invalid key", str(context.exception))
        self.assertNotIn("secret-token", str(context.exception))

    def test_http_200_provider_rejection_includes_nested_diagnostic_and_redacts_key(self):
        class Response:
            status_code = 200
            headers = {"Content-Type": "application/json"}
            text = '{"status": false, "payload": {"errorMessage": "Invalid API key secret-token"}}'

            def raise_for_status(self):
                return None

            def json(self):
                return {"status": False, "payload": {"errorMessage": "Invalid API key secret-token"}}

        class Session:
            def get(self, *args, **kwargs):
                return Response()

        with self.assertRaises(RuntimeError) as context:
            _get_json(Session(), "https://cordis.europa.eu/api/test", {"key": "secret-token"})
        self.assertIn("HTTP 200", str(context.exception))
        self.assertIn("Invalid API key", str(context.exception))
        self.assertNotIn("secret-token", str(context.exception))

    def test_http_200_rejection_without_known_error_fields_includes_redacted_body(self):
        class Response:
            status_code = 200
            headers = {"Content-Type": "application/json"}
            text = '{"status": false, "message": "Request rejected for secret-token"}'

            def raise_for_status(self):
                return None

            def json(self):
                return {"status": False, "unexpected": "provider response"}

        class Session:
            def get(self, *args, **kwargs):
                return Response()

        with self.assertRaises(RuntimeError) as context:
            _get_json(Session(), "https://cordis.europa.eu/api/test", {"key": "secret-token"})
        self.assertIn("status=False", str(context.exception))
        self.assertIn("[REDACTED]", str(context.exception))
        self.assertNotIn("secret-token", str(context.exception))

    def test_http_error_does_not_leak_api_key_from_request_url(self):
        class Response:
            status_code = 403
            headers = {"Content-Type": "application/json"}

            def raise_for_status(self):
                request = requests.Request(
                    "GET", "https://cordis.europa.eu/api/test?key=secret-token"
                ).prepare()
                raise requests.HTTPError("403 Client Error for url: " + request.url, response=self)

            def json(self):
                return {"status": False, "payload": {"message": "Invalid key secret-token"}}

        class Session:
            def get(self, *args, **kwargs):
                return Response()

        with self.assertRaises(RuntimeError) as context:
            _get_json(Session(), "https://cordis.europa.eu/api/test", {"key": "secret-token"})
        self.assertIn("HTTP 403", str(context.exception))
        self.assertNotIn("secret-token", str(context.exception))
        self.assertNotIn("key=", str(context.exception))

    def test_transport_error_redacts_api_key_from_url(self):
        class Session:
            def get(self, url, **kwargs):
                raise requests.ConnectionError("Connection failed for " + url)

        with self.assertRaises(RuntimeError) as context:
            _get_json(Session(), "https://cordis.europa.eu/api/test", {"key": "secret-token"})
        self.assertNotIn("secret-token", str(context.exception))
        self.assertIn("[REDACTED]", str(context.exception))


if __name__ == "__main__":
    unittest.main()
