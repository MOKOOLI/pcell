import unittest

from collectors.epo_ops import parse_records


SAMPLE = """<?xml version="1.0" encoding="UTF-8"?>
<ops:world-patent-data xmlns:ops="http://ops.epo.org" xmlns="http://www.epo.org/exchange">
  <exchange-documents>
    <exchange-document country="EP" doc-number="1234567" kind="A1" family-id="037717388">
      <bibliographic-data>
        <publication-reference>
          <document-id><country>EP</country><doc-number>1234567</doc-number><kind>A1</kind><date>20240117</date></document-id>
        </publication-reference>
        <application-reference>
          <document-id><country>EP</country><doc-number>23123456</doc-number><date>20230620</date></document-id>
        </application-reference>
        <invention-title lang="en">Engineered CAR-T cell therapy</invention-title>\n        <parties><inventors><inventor><inventor-name><name>Inventor Person</name></inventor-name></inventor></inventors><applicants><applicant><applicant-name><name>Example Cell Therapeutics</name></applicant-name></applicant></applicants></parties>
      </bibliographic-data>
    </exchange-document>
    <exchange-document country="EP" doc-number="1234567" kind="A1">
      <bibliographic-data>
        <publication-reference>
          <document-id><country>EP</country><doc-number>1234567</doc-number><kind>A1</kind></document-id>
        </publication-reference>
        <invention-title lang="en">Engineered CAR-T cell therapy</invention-title>
      </bibliographic-data>
    </exchange-document>
  </exchange-documents>
</ops:world-patent-data>
"""


class EpoOpsParserTests(unittest.TestCase):
    def test_extracts_bibliographic_identity_and_modality(self):
        items = parse_records(SAMPLE)
        self.assertEqual(len(items), 1)
        item = items[0]
        self.assertEqual(item["patent_publication_number"], "1234567")
        self.assertEqual(item["publication_country"], "EP")
        self.assertIsNone(item["patent_number"])
        self.assertEqual(item["patent_publication_date"], "2024-01-17")
        self.assertEqual(item["published_at"], "2024-01-17")
        self.assertEqual(item["patent_application_number"], "23123456")
        self.assertEqual(item["application_country"], "EP")
        self.assertEqual(item["patent_filing_date"], "2023-06-20")
        self.assertEqual(item["patent_applicant"], "Example Cell Therapeutics")
        self.assertEqual(item["patent_family_id"], "037717388")
        self.assertEqual(item["patent_family_source"], "EPO OPS")
        self.assertEqual(item["company"], "Example Cell Therapeutics")
        self.assertEqual(item["external_id"], "EPO-EP-1234567-A1")
        self.assertIn("tech:CAR-T", item["tags"])
        self.assertIn("evidence-tier:primary", item["tags"])
        self.assertIn("index-host:ops.epo.org", item["tags"])
        self.assertEqual(item["source_type"], "patent")
        self.assertEqual(item["source_name"], "European Patent Office — Open Patent Services")
        self.assertIn("CC=EP&NR=1234567&KC=A1", item["original_url"])

    def test_rejects_generic_stem_cell_culture_and_diagnostic_biomarker_patents(self):
        for title in (
            "Methods for improving stem cell culture",
            "Extracellular vesicle biomarkers for pancreatic cancer detection",
            "Maturation of induced hepatocyte-like cells",
        ):
            with self.subTest(title=title):
                xml = SAMPLE.replace("Engineered CAR-T cell therapy", title)
                self.assertEqual(parse_records(xml), [])

    def test_accepts_french_car_t_cell_therapy_patent_titles(self):
        xml = SAMPLE.replace(
            "Engineered CAR-T cell therapy",
            "Thérapie par lymphocytes T CAR in vivo",
        )
        self.assertEqual(len(parse_records(xml)), 1)

    def test_accepts_explicit_gene_therapy_and_therapeutic_gene_editing_patents(self):
        for title in (
            "AAV-mediated gene therapy for hemophilia",
            "CRISPR correction of a pathogenic variant for treatment of sickle cell disease",
        ):
            with self.subTest(title=title):
                xml = SAMPLE.replace("Engineered CAR-T cell therapy", title)
                self.assertEqual(len(parse_records(xml)), 1)

    def test_empty_or_non_xml_payload_is_not_silently_accepted(self):
        with self.assertRaises(Exception):
            parse_records("not xml")

    def test_rejects_impossible_publication_and_filing_dates(self):
        xml = SAMPLE.replace("<date>20240117</date>", "<date>20241340</date>", 1)
        xml = xml.replace("<date>20230620</date>", "<date>20230230</date>", 1)
        item = parse_records(xml)[0]
        self.assertIsNone(item["patent_publication_date"])
        self.assertIsNone(item["published_at"])
        self.assertIsNone(item["patent_filing_date"])


    def test_ignores_nonconforming_family_id_attribute(self):
        xml = SAMPLE.replace('family-id="037717388"', 'family-id="DOCDB-12345"')
        item = parse_records(xml)[0]
        self.assertIsNone(item["patent_family_id"])
        self.assertIsNone(item["patent_family_source"])

    def test_family_id_is_not_invented_when_registry_omits_attribute(self):
        xml = SAMPLE.replace(' family-id="037717388"', '')
        item = parse_records(xml)[0]
        self.assertIsNone(item["patent_family_id"])
        self.assertIsNone(item["patent_family_source"])

    def test_publication_country_is_not_inferred_from_application_country(self):
        xml = SAMPLE.replace(
            '<document-id><country>EP</country><doc-number>1234567</doc-number><kind>A1</kind><date>20240117</date></document-id>',
            '<document-id><doc-number>1234567</doc-number><kind>A1</kind><date>20240117</date></document-id>',
            1,
        ).replace(
            '<document-id><country>EP</country><doc-number>23123456</doc-number><date>20230620</date></document-id>',
            '<document-id><country>WO</country><doc-number>23123456</doc-number><date>20230620</date></document-id>',
            1,
        )
        item = parse_records(xml)[0]
        self.assertEqual(item["publication_country"], "EP")
        self.assertEqual(item["application_country"], "WO")

    def test_skips_record_when_publication_country_is_unavailable(self):
        xml = SAMPLE.replace('country="EP" doc-number="1234567"', 'doc-number="1234567"')
        xml = xml.replace(
            '<country>EP</country><doc-number>1234567</doc-number>',
            '<doc-number>1234567</doc-number>',
        ).replace(
            '<country>EP</country><doc-number>23123456</doc-number>',
            '<country>WO</country><doc-number>23123456</doc-number>',
            1,
        )
        self.assertEqual(parse_records(xml), [])


if __name__ == "__main__":
    unittest.main()
