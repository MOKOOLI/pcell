import unittest
from unittest.mock import patch
from types import SimpleNamespace

from collectors import fda


class FDAProvenanceTests(unittest.TestCase):
    def test_uses_canonical_fda_cber_product_page_without_redirect_parameter(self):
        self.assertEqual(
            fda.URL,
            "https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products/approved-cellular-and-gene-therapy-products",
        )

    def test_fda_product_records_are_marked_as_primary_regulatory_source(self):
        html = """
        <table>
          <tr><td><a href="/vaccines-blood-biologics/cellular-gene-therapy-products/example">Example Cell Product</a></td><td>Example Manufacturer</td></tr>
        </table>
        """
        response = SimpleNamespace(status_code=200, url=fda.URL, text=html, raise_for_status=lambda: None)
        with (
            patch.object(fda.requests, "get", return_value=response),
            patch.object(fda, "save", return_value=1) as save,
        ):
            fda.run()

        item = save.call_args.args[0][0]
        self.assertEqual(item["source_name"], "US FDA – CBER")
        self.assertIn("evidence-tier:primary", item["tags"])
        self.assertIn("index-host:fda.gov", item["tags"])
        self.assertIn("licensed-product", item["tags"])


if __name__ == "__main__":
    unittest.main()
