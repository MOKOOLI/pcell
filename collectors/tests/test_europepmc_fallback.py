import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import europepmc


class EuropePMCFallbackTests(unittest.TestCase):
    def test_split_queries_recover_when_broad_query_returns_500(self):
        record = {
            "title": "CAR-T cell therapy manufacturing study",
            "doi": "10.1000/pcell-fallback",
            "abstractText": "A study of cell therapy manufacturing.",
            "pubTypeList": {"pubType": ["Journal Article"]},
        }
        payload = {
            "resultList": {"result": [record]},
            "nextCursorMark": "*",
        }
        primary_query = f"({europepmc.TERMS}) AND FIRST_PDATE:"
        def fake_request(query, cursor, session=None, sleep=None):
            if query.startswith(primary_query):
                raise RuntimeError("500 Server Error")
            return payload

        with patch.object(europepmc, "_request_page", side_effect=fake_request), \
             patch.object(europepmc, "save", return_value=1) as save_mock, \
             patch.object(europepmc, "_record_health"):
            result = europepmc.run(session=object(), sleep=lambda _: None)

        self.assertTrue(result["fallback_used"])
        self.assertEqual(result["seen"], 1)
        self.assertEqual(result["inserted"], 1)
        self.assertEqual(save_mock.call_count, 1)

    def test_successful_broad_query_does_not_use_fallback(self):
        payload = {"resultList": {"result": []}, "nextCursorMark": "*"}
        with patch.object(europepmc, "_request_page", return_value=payload) as request_mock, \
             patch.object(europepmc, "save", return_value=0), \
             patch.object(europepmc, "_record_health"):
            result = europepmc.run(session=object(), sleep=lambda _: None)

        self.assertFalse(result["fallback_used"])
        self.assertEqual(request_mock.call_count, 1)


if __name__ == "__main__":
    unittest.main()
