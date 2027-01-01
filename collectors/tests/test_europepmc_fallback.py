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


    def test_request_page_retries_when_http_200_body_is_not_json(self):
        class FakeResponse:
            status_code = 200
            headers = {"Content-Type": "text/html"}
            text = "<html>temporary upstream error</html>"

            def raise_for_status(self):
                return None

            def json(self):
                raise ValueError("Expecting value")

        class FakeSession:
            def __init__(self):
                self.calls = 0

            def get(self, *args, **kwargs):
                self.calls += 1
                if self.calls == 1:
                    return FakeResponse()
                class GoodResponse:
                    status_code = 200
                    headers = {"Content-Type": "application/json"}
                    text = '{"resultList":{"result":[]},"nextCursorMark":"*"}'

                    def raise_for_status(self):
                        return None

                    def json(self):
                        return {"resultList": {"result": []}, "nextCursorMark": "*"}

                return GoodResponse()

        session = FakeSession()
        result = europepmc._request_page("test query", "*", session=session, sleep=lambda _: None)
        self.assertEqual(result["resultList"]["result"], [])
        self.assertEqual(session.calls, 2)

    def test_request_page_does_not_retry_permanent_http_4xx(self):
        class FakeResponse:
            status_code = 403
            headers = {"Content-Type": "application/json"}

            def raise_for_status(self):
                raise requests.HTTPError("403 Forbidden", response=self)

        class FakeSession:
            def __init__(self):
                self.calls = 0

            def get(self, *args, **kwargs):
                self.calls += 1
                return FakeResponse()

        import requests
        session = FakeSession()
        with self.assertRaises(requests.HTTPError):
            europepmc._request_page("test query", "*", session=session, sleep=lambda _: None)
        self.assertEqual(session.calls, 1)

    def test_request_page_retries_rate_limit_http_429(self):
        class FakeResponse:
            status_code = 429
            headers = {"Content-Type": "application/json"}

            def raise_for_status(self):
                raise requests.HTTPError("429 Too Many Requests", response=self)

        class FakeSession:
            def __init__(self):
                self.calls = 0

            def get(self, *args, **kwargs):
                self.calls += 1
                if self.calls == 1:
                    return FakeResponse()

                class GoodResponse:
                    status_code = 200
                    headers = {"Content-Type": "application/json"}

                    def raise_for_status(self):
                        return None

                    def json(self):
                        return {"resultList": {"result": []}, "nextCursorMark": "*"}

                return GoodResponse()

        import requests
        session = FakeSession()
        result = europepmc._request_page("test query", "*", session=session, sleep=lambda _: None)
        self.assertEqual(result["resultList"]["result"], [])
        self.assertEqual(session.calls, 2)

    def test_request_page_rejects_non_object_json_payload(self):
        class FakeResponse:
            status_code = 200
            headers = {"Content-Type": "application/json"}
            text = "[]"

            def raise_for_status(self):
                return None

            def json(self):
                return []

        class FakeSession:
            def get(self, *args, **kwargs):
                return FakeResponse()

        with self.assertRaisesRegex(ValueError, "not an object"):
            europepmc._request_page("test query", "*", session=FakeSession(), sleep=lambda _: None)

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
