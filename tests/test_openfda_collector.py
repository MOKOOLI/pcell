import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
import openfda


class Response:
    def __init__(self, payload, status_code=200):
        self.payload = payload
        self.status_code = status_code

    def json(self):
        return self.payload

    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")


class Session:
    def __init__(self, response):
        self.response = response
        self.calls = []

    def get(self, url, **kwargs):
        self.calls.append((url, kwargs))
        return self.response


class OpenFdaDrugsAtFdaTests(unittest.TestCase):
    def test_searches_live_drugsfda_product_brand_name_field_first(self):
        session = Session(Response({"results": []}))
        self.assertEqual(openfda._records_for_name(session, "KYMRIAH"), [])
        self.assertEqual(
            session.calls[0][1]["params"]["search"],
            'products.brand_name:"KYMRIAH"',
        )
        self.assertEqual(
            session.calls[1][1]["params"]["search"],
            'openfda.brand_name:"KYMRIAH"',
        )

    def test_falls_back_to_harmonized_brand_name_when_product_field_has_no_match(self):
        class SequenceSession:
            def __init__(self):
                self.calls = []
                self.responses = [
                    Response({"error": {"code": "NOT_FOUND"}}, status_code=404),
                    Response({"results": [{"application_number": "125646"}]}),
                ]

            def get(self, url, **kwargs):
                self.calls.append((url, kwargs))
                return self.responses.pop(0)

        session = SequenceSession()
        rows = openfda._records_for_name(session, "KYMRIAH")
        self.assertEqual(rows[0]["application_number"], "125646")
        self.assertEqual(len(session.calls), 2)
        self.assertEqual(session.calls[1][1]["params"]["search"], 'openfda.brand_name:"KYMRIAH"')

    def test_extracts_brand_name_from_openfda_section(self):
        payload = {
            "results": [{
                "application_number": "125646",
                "sponsor_name": "Novartis Pharmaceuticals Corporation",
                "openfda": {
                    "brand_name": ["KYMRIAH"],
                    "manufacturer_name": ["Novartis Pharmaceuticals Corporation"],
                },
                "products": [{
                    "brand_name": "KYMRIAH",
                    "active_ingredients": [{"name": "tisagenlecleucel", "strength": "1"}],
                }],
                "submissions": [{
                    "submission_type": "ORIG",
                    "submission_status": "AP",
                    "submission_status_date": "20170830",
                }],
            }]
        }
        session = Session(Response(payload))
        saved = []

        def fake_save(items, update_existing=False):
            saved.append((items, update_existing))
            return 1

        with (
            patch.object(openfda, "PRODUCT_NAMES", ("KYMRIAH",)),
            patch.object(openfda, "save", side_effect=fake_save),
        ):
            openfda.run(session=session)

        self.assertEqual(len(saved), 1)
        items, update_existing = saved[0]
        self.assertTrue(update_existing)
        self.assertEqual(len(items), 1)
        item = items[0]
        self.assertEqual(item["title_en"], "FDA record — KYMRIAH")
        self.assertIn("tisagenlecleucel", item["summary_en"])
        self.assertIn("Latest submission status date: 2017-08-30", item["summary_en"])
        self.assertEqual(item["company"], "Novartis Pharmaceuticals Corporation")
        self.assertEqual(
            item["original_url"],
            "https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=125646",
        )
        self.assertEqual(item["source_confidence"], "primary_registry")

    def test_treats_openfda_not_found_as_no_match(self):
        session = Session(Response({"error": {"code": "NOT_FOUND"}}, status_code=404))
        self.assertEqual(openfda._records_for_name(session, "UNKNOWN PRODUCT"), [])


if __name__ == "__main__":
    unittest.main()
