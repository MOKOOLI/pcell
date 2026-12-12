import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
import api_radar


class ApiRadarResilienceTests(unittest.TestCase):
    def test_transient_http_503_is_retried(self):
        unavailable = requests.Response()
        unavailable.status_code = 503
        available = requests.Response()
        available.status_code = 200

        class Session:
            def __init__(self):
                self.calls = 0

            def get(self, *_args, **_kwargs):
                self.calls += 1
                return unavailable if self.calls == 1 else available

        session = Session()
        with patch("collectors.api_radar.time.sleep"):
            response = api_radar._get_with_retry(session, "https://example.org/api")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(session.calls, 2)

    def test_one_provider_failure_does_not_abort_remaining_api_providers(self):
        telemetry = []
        def health(provider, status, duration, seen=0, inserted=0, error=None):
            telemetry.append((provider, status, error))

        with (
            patch.object(api_radar, "fetch_europe_pmc", side_effect=requests.HTTPError("503 unavailable")),
            patch.object(api_radar, "fetch_pubmed", return_value=[]),
            patch.object(api_radar, "fetch_biorxiv", return_value=[]),
            patch.object(api_radar, "fetch_crossref", return_value=[]),
            patch.object(api_radar, "fetch_openalex", return_value=[]),
            patch.object(api_radar, "save", return_value=0),
            patch.object(api_radar, "record_provider_run", side_effect=health),
        ):
            api_radar.run()

        self.assertEqual(len(telemetry), 6)
        self.assertEqual(telemetry[0][1], "failed")
        self.assertTrue(all(row[1] == "success" for row in telemetry[1:]))


if __name__ == "__main__":
    unittest.main()
