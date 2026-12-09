import unittest
from collectors.entities import extract_record_entities, normalize_key

class EntityExtractionTests(unittest.TestCase):
    def test_explicit_sponsor_and_registry_id(self):
        items = extract_record_entities({"source_type":"clinical_trial","company":"Example Hospital",
            "external_id":"NCT01234567","original_url":"https://clinicaltrials.gov/study/NCT01234567"})
        self.assertIn(("organization","Example Hospital","lead_sponsor","Example Hospital","explicit-source-field"), items)
        self.assertIn(("trial","NCT01234567","registry_identifier","NCT01234567","explicit-identifier"), items)

    def test_only_known_modality_taxonomy_tags_are_linked(self):
        items = extract_record_entities({"tags":["tech:car-t","tech:unknown"]})
        self.assertEqual(items, [("modality","CAR-T","taxonomy_tag","tech:car-t","taxonomy-tag")])

    def test_exosome_taxonomy_slug_with_slash_normalization(self):
        items = extract_record_entities({"tags":["tech:exosome---ev"]})
        self.assertEqual(items, [("modality","Exosome / EV","taxonomy_tag","tech:exosome---ev","taxonomy-tag")])

    def test_conditions_and_interventions_keep_source_provenance(self):
        items = extract_record_entities({"conditions":["Lymphoma"],"interventions":["CAR T cells"]})
        self.assertIn(("indication","Lymphoma","conditions","Lymphoma","explicit-source-field"), items)
        self.assertIn(("intervention","CAR T cells","interventions","CAR T cells","explicit-source-field"), items)


    def test_curated_company_headline_mention_is_linked_as_organization(self):
        items = extract_record_entities({"tags":["company-mention:Novartis"]})
        self.assertIn(("organization","Novartis","headline_mention","Novartis","curated-name-match"), items)

    def test_normalization(self):
        self.assertEqual(normalize_key("  CAR-T / Therapy "), "car-t-therapy")

if __name__ == "__main__":
    unittest.main()
