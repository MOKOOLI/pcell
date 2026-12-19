import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from source_registry import CREDENTIAL_ENV_REQUIREMENTS, CREDENTIAL_PROVIDER_MAP, SOURCES, _credential_missing_reason, _credentialed_provider_result, _fda_access_challenge, _http_failure_state


class FakeCursor:
    def __init__(self, row):
        self.row = row
        self.query = None
        self.params = None

    def execute(self, query, params=None):
        self.query = query
        self.params = params

    def fetchone(self):
        return self.row


class CredentialedSourceHealthTests(unittest.TestCase):
    def test_fundingdata_success_is_connected(self):
        cursor = FakeCursor(("success", "2026-12-17T08:00:00Z", 20, None))
        result = _credentialed_provider_result(cursor, "fundingdata-api")
        self.assertEqual(result[0], "connected")
        self.assertEqual(result[2], 20)
        self.assertEqual(cursor.params, (["FundingData"],))

    def test_success_without_records_is_reachable_empty(self):
        cursor = FakeCursor(("success", "2026-12-17T08:00:00Z", 0, None))
        result = _credentialed_provider_result(cursor, "epo-ops")
        self.assertEqual(result[0], "reachable_empty")
        self.assertEqual(cursor.params, (["EPO OPS merged ingestion", "EPO OPS OAuth token"],))

    def test_failed_provider_is_unreachable(self):
        cursor = FakeCursor(("failed", "2026-12-17T08:00:00Z", 0, "HTTP 503"))
        result = _credentialed_provider_result(cursor, "fundingdata-api")
        self.assertEqual(result[0], "unreachable")
        self.assertEqual(result[3], "HTTP 503")

    def test_grants_gov_success_is_connected_from_real_collector_run(self):
        cursor = FakeCursor(("success", "2026-12-17T08:00:00Z", 14, None))
        result = _credentialed_provider_result(cursor, "grants-gov-api")
        self.assertEqual(result[0], "connected")
        self.assertEqual(result[2], 14)
        self.assertEqual(cursor.params, (["Grants.gov"],))

    def test_grants_gov_failure_is_reported_as_unreachable(self):
        cursor = FakeCursor(("failed", "2026-12-17T08:00:00Z", 0, "All requests timed out"))
        result = _credentialed_provider_result(cursor, "grants-gov-api")
        self.assertEqual(result[0], "unreachable")
        self.assertIn("timed out", result[3])

    def test_openalex_awards_is_catalogued_until_a_verified_keyed_provider_run(self):
        source = next(item for item in SOURCES if item["key"] == "openalex-awards")
        self.assertEqual(source["mode"], "credentialed_api")
        self.assertIn("OPENALEX_API_KEY", source["credential_reason"])
        self.assertEqual(CREDENTIAL_PROVIDER_MAP["openalex-awards"], ("OpenAlex Awards",))
        self.assertIsNone(_credentialed_provider_result(FakeCursor(None), "openalex-awards"))
        self.assertIn("OPENALEX_API_KEY", _credential_missing_reason("openalex-awards", {}))
        self.assertIsNone(_credential_missing_reason("openalex-awards", {"OPENALEX_API_KEY": "verified-key"}))
        works_source = next(item for item in SOURCES if item["key"] == "openalex")
        self.assertEqual(works_source["api_key_env"], "OPENALEX_API_KEY")
        self.assertIn("OPENALEX_API_KEY", _credential_missing_reason("openalex", {}))
        self.assertIsNone(_credential_missing_reason("openalex", {"OPENALEX_API_KEY": "verified-key"}))
        self.assertIn("FUNDINGDATA_API_KEY", _credential_missing_reason("fundingdata-api", {}))
        self.assertIsNone(_credential_missing_reason("fundingdata-api", {"FUNDINGDATA_API_KEY": "configured"}))
        self.assertIn("EPO_OPS_CONSUMER_KEY", _credential_missing_reason("epo-ops", {}))
        self.assertIsNotNone(_credential_missing_reason("epo-ops", {"EPO_OPS_CONSUMER_KEY": "key"}))
        self.assertIsNone(_credential_missing_reason("epo-ops", {"EPO_OPS_CONSUMER_KEY": "key", "EPO_OPS_CONSUMER_SECRET": "secret"}))

    def test_uspto_health_uses_real_collector_runs(self):
        self.assertEqual(CREDENTIAL_PROVIDER_MAP["uspto-odp"], ("USPTO ODP merged ingestion",))
        cursor = FakeCursor(("success", "2026-12-19T08:00:00Z", 8, None))
        result = _credentialed_provider_result(cursor, "uspto-odp")
        self.assertEqual(result[0], "connected")
        self.assertEqual(result[2], 8)
        self.assertIn("USPTO_ODP_API_KEY", _credential_missing_reason("uspto-odp", {}))
        self.assertIsNone(_credential_missing_reason("uspto-odp", {"USPTO_ODP_API_KEY": "configured"}))

    def test_cordis_health_uses_real_collector_runs(self):
        self.assertEqual(CREDENTIAL_PROVIDER_MAP["cordis-project-api"], ("CORDIS",))
        cursor = FakeCursor(("success", "2026-12-19T08:00:00Z", 12, None))
        result = _credentialed_provider_result(cursor, "cordis-project-api")
        self.assertEqual(result[0], "connected")
        self.assertEqual(result[2], 12)

    def test_cordis_without_provider_run_remains_unresolved(self):
        self.assertIsNone(_credentialed_provider_result(FakeCursor(None), "cordis-project-api"))

    def test_rate_limit_is_reachable_not_unreachable(self):
        self.assertEqual(_http_failure_state(429), "reachable")
        self.assertEqual(_http_failure_state(503), "unreachable")

    def test_fda_cber_source_uses_canonical_approved_products_url(self):
        source = next(item for item in SOURCES if item["key"] == "fda-cber")
        self.assertNotIn("redirect=1", source["url"])
        self.assertTrue(source["url"].endswith("/approved-cellular-and-gene-therapy-products"))

    def test_fda_abuse_detection_redirect_is_recognized_as_access_challenge(self):
        class Response:
            url = "https://www.fda.gov/apology_objects/abuse-detection-apology.html"
            text = "Abuse detection apology"

        self.assertTrue(_fda_access_challenge(Response()))

    def test_regular_fda_response_is_not_misclassified_as_access_challenge(self):
        class Response:
            url = "https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products"
            text = "Cellular and Gene Therapy Products"

        self.assertFalse(_fda_access_challenge(Response()))


if __name__ == "__main__":
    unittest.main()
