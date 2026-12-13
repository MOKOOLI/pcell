"""Contract tests for ClinicalTrials.gov API v2 pagination."""
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import clinicaltrials


class FakeResponse:
    def __init__(self, payload):
        self.payload = payload

    def raise_for_status(self):
        return None

    def json(self):
        return self.payload


class ClinicalTrialsPaginationTests(unittest.TestCase):
    @patch("clinicaltrials.requests.get")
    def test_next_page_token_is_reused_with_identical_search_parameters(self, get):
        get.side_effect = [
            FakeResponse({
                "studies": [{"id": "page-1"}],
                "nextPageToken": "token-for-page-2",
            }),
            FakeResponse({
                "studies": [{"id": "page-2"}],
            }),
        ]

        studies = list(clinicaltrials.fetch_studies(location="Iran"))

        self.assertEqual(studies, [{"id": "page-1"}, {"id": "page-2"}])
        self.assertEqual(get.call_count, 2)
        first_params = get.call_args_list[0].kwargs["params"]
        second_params = get.call_args_list[1].kwargs["params"]

        self.assertNotIn("pageToken", first_params)
        self.assertEqual(second_params["pageToken"], "token-for-page-2")
        for key in ("query.term", "query.locn", "sort", "pageSize", "countTotal"):
            self.assertEqual(second_params[key], first_params[key])

    @patch("clinicaltrials.requests.get")
    def test_pagination_stops_when_next_page_token_is_absent(self, get):
        get.return_value = FakeResponse({"studies": [{"id": "only-page"}]})

        studies = list(clinicaltrials.fetch_studies())

        self.assertEqual(studies, [{"id": "only-page"}])
        self.assertEqual(get.call_count, 1)

    @patch("clinicaltrials.requests.get")
    def test_pagination_respects_max_pages(self, get):
        get.side_effect = [
            FakeResponse({
                "studies": [{"page": page}],
                "nextPageToken": f"token-{page + 1}",
            })
            for page in range(clinicaltrials.MAX_PAGES)
        ]

        studies = list(clinicaltrials.fetch_studies())

        self.assertEqual(len(studies), clinicaltrials.MAX_PAGES)
        self.assertEqual(get.call_count, clinicaltrials.MAX_PAGES)


if __name__ == "__main__":
    unittest.main()
