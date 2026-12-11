import unittest

from collectors.uspto import parse_records, _record_url


class UsptoPatentParserTests(unittest.TestCase):
    def test_keeps_application_and_publication_numbers_separate(self):
        items = parse_records({
            "patentFileWrapperDataBag": [{
                "applicationNumberText": "17987654",
                "applicationMetaData": {
                    "inventionTitle": "Engineered CAR-T cell therapy",
                    "publicationNumber": "20240123456",
                    "patentNumber": "12345678",
                    "filingDate": "2023-04-12",
                    "grantDate": "2025-02-18",
                    "earliestPublicationDate": "2024-10-24",
                    "publicationDateBag": ["2024-10-24"],
                    "firstApplicantName": "Example Therapeutics Inc.",
                },
            }]
        })
        self.assertEqual(len(items), 1)
        item = items[0]
        self.assertEqual(item["patent_application_number"], "17987654")
        self.assertEqual(item["patent_publication_number"], "20240123456")
        self.assertEqual(item["patent_number"], "12345678")
        self.assertEqual(item["patent_country"], "US")
        self.assertEqual(item["application_country"], "US")
        self.assertEqual(item["publication_country"], "US")
        self.assertEqual(item["patent_filing_date"], "2023-04-12")
        self.assertEqual(item["patent_grant_date"], "2025-02-18")
        self.assertEqual(item["patent_publication_date"], "2024-10-24")
        self.assertEqual(item["published_at"], "2024-10-24")
        self.assertEqual(item["original_url"], "https://patentcenter.uspto.gov/applications/17987654")
        self.assertIn("tech:CAR-T", item["tags"])
        self.assertIn("evidence-tier:primary", item["tags"])
        self.assertIn("index-host:api.uspto.gov", item["tags"])
        self.assertEqual(item["source_type"], "patent")

    def test_does_not_create_publication_url_from_application_number(self):
        url = _record_url("16123456", None, None)
        self.assertEqual(url, "https://patentcenter.uspto.gov/applications/16123456")
        self.assertNotIn("patents.google.com", url)

    def test_uses_publication_number_only_when_no_application_number(self):
        url = _record_url(None, "20240123456", None)
        self.assertEqual(url, "https://patents.google.com/patent/US20240123456")

    def test_does_not_label_publication_number_as_grant_number(self):
        items = parse_records({"patentFileWrapperDataBag": [{
            "applicationNumberText": "17987659",
            "applicationMetaData": {
                "inventionTitle": "Engineered stem cell therapy",
                "publicationNumber": "20240123457",
            },
        }]})
        self.assertEqual(items[0]["patent_publication_number"], "20240123457")
        self.assertEqual(items[0]["publication_country"], "US")
        self.assertIsNone(items[0]["patent_number"])

    def test_skips_records_without_title_or_application_number(self):
        items = parse_records({"patentFileWrapperDataBag": [
            {"applicationNumberText": "123", "applicationMetaData": {"inventionTitle": ""}},
            {"applicationMetaData": {"inventionTitle": "CAR-T platform"}},
        ]})
        self.assertEqual(items, [])

    def test_deduplicates_same_application_across_search_terms(self):
        record = {
            "applicationNumberText": "17987654",
            "applicationMetaData": {"inventionTitle": "CAR-T cell therapy"},
        }
        items = parse_records({"patentFileWrapperDataBag": [record, record]})
        self.assertEqual(len(items), 1)

    def test_modality_tags_are_title_evidence_not_assumed_for_all_patents(self):
        items = parse_records({"patentFileWrapperDataBag": [{
            "applicationNumberText": "17987655",
            "applicationMetaData": {"inventionTitle": "Bioreactor for cell manufacturing"},
        }]})
        self.assertIn("tech:cell-manufacturing", items[0]["tags"])
        self.assertNotIn("tech:CAR-T", items[0]["tags"])

    def test_uses_publication_date_bag_when_earliest_date_missing(self):
        items = parse_records({"patentFileWrapperDataBag": [{
            "applicationNumberText": "17987656",
            "applicationMetaData": {
                "inventionTitle": "Stem cell processing platform",
                "publicationDateBag": ["not-a-date", "2024-08-15"],
            },
        }]})
        self.assertEqual(items[0]["patent_publication_date"], "2024-08-15")
        self.assertEqual(items[0]["published_at"], "2024-08-15")

    def test_ignores_invalid_patent_dates(self):
        items = parse_records({"patentFileWrapperDataBag": [{
            "applicationNumberText": "17987657",
            "applicationMetaData": {
                "inventionTitle": "CAR-T cell manufacturing",
                "filingDate": "not-a-date",
                "grantDate": "2025-99-99",
                "earliestPublicationDate": "2024-99-99",
            },
        }]})
        self.assertIsNone(items[0]["patent_filing_date"])
        self.assertIsNone(items[0]["patent_grant_date"])
        self.assertIsNone(items[0]["patent_publication_date"])
        self.assertIsNone(items[0]["published_at"])

    def test_rejects_non_iso_date_shapes(self):
        items = parse_records({"patentFileWrapperDataBag": [{
            "applicationNumberText": "17987658",
            "applicationMetaData": {
                "inventionTitle": "CAR-T manufacturing platform",
                "filingDate": "20240412",
                "grantDate": "2025-W08-1",
                "earliestPublicationDate": "2024-10-24",
            },
        }]})
        self.assertIsNone(items[0]["patent_filing_date"])
        self.assertIsNone(items[0]["patent_grant_date"])
        self.assertEqual(items[0]["patent_publication_date"], "2024-10-24")


if __name__ == "__main__":
    unittest.main()
