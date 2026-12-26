import unittest

from collectors.fda_purple_book import DOWNLOADS_URL, parse_purple_book_csv


class FDAPurpleBookProductIndexTests(unittest.TestCase):
    def test_records_match_the_public_products_page_filter_and_link_to_official_source(self):
        csv_text = """Proprietary Name,Proper Name,Applicant,BLA Number,Product Number,Approval Date,Center,License Type,Route of Administration,Marketing Status
Example CAR-T,Autologous CD19-directed genetically modified T cells,Example Bio,761999,1,01/15/2026,CBER,BLA,Intravenous,Licensed
"""
        records = parse_purple_book_csv(
            csv_text,
            "https://purplebooksearch.fda.gov/2026/December/purplebook-search-December-data-download.csv",
        )

        self.assertEqual(len(records), 1)
        record = records[0]
        self.assertIn("fda", record["tags"])
        self.assertIn("licensed-product", record["tags"])
        self.assertIn("article-57", record["tags"]) is False
        self.assertEqual(record["original_url"], DOWNLOADS_URL)
        self.assertEqual(record["source_name"], "US FDA — Purple Book")
        self.assertEqual(record["external_id"], "FDA-PURPLE-BOOK:761999|1|example car-t|autologous cd19-directed genetically modified t cells")

    def test_unrelated_biological_products_are_not_classified_as_cgt(self):
        csv_text = """Proprietary Name,Proper Name,Applicant,BLA Number,Product Number,Approval Date,Center,License Type,Route of Administration,Marketing Status
Example Antibody,Monoclonal antibody,Example Bio,761998,1,01/15/2026,CBER,BLA,Intravenous,Licensed
"""
        self.assertEqual(
            parse_purple_book_csv(csv_text, "https://example.test/monthly.csv"),
            [],
        )


if __name__ == "__main__":
    unittest.main()
