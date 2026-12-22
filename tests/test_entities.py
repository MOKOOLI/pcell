import unittest
from collectors.entities import (extract_record_entities, normalize_key,
    organization_match_key, suggest_organization_alias_candidates, alias_candidate_values)

class EntityExtractionTests(unittest.TestCase):
    def test_explicit_sponsor_and_registry_id(self):
        items = extract_record_entities({"source_type":"clinical_trial","company":"Example Hospital",
            "external_id":"NCT01234567","original_url":"https://clinicaltrials.gov/study/NCT01234567"})
        self.assertIn(("organization","Example Hospital","lead_sponsor","Example Hospital","explicit-source-field"), items)
        self.assertIn(("trial","NCT01234567","registry_identifier","NCT01234567","explicit-identifier"), items)

    def test_patent_links_structured_applicant_and_publication_identifier(self):
        items = extract_record_entities({
            "source_type": "patent",
            "company": "Potentially ambiguous fallback name",
            "patent_applicant": "Example Cell Therapeutics",
            "patent_publication_number": "EP1234567",
            "patent_application_number": "EP2023123456",
            "external_id": "EPO-EP-1234567-A1",
        })
        self.assertIn(("organization", "Example Cell Therapeutics", "patent_applicant",
                       "Example Cell Therapeutics", "patent-applicant-field"), items)
        self.assertIn(("patent", "EPO-EP-1234567-A1", "patent_publication_number",
                       "EP1234567", "explicit-patent-identifier"), items)
        self.assertFalse(any(item[1] == "Potentially ambiguous fallback name" for item in items))

    def test_patent_without_applicant_is_not_assigned_to_a_company(self):
        items = extract_record_entities({
            "source_type": "patent",
            "patent_application_number": "US20240012345",
            "external_id": "US-APP-20240012345",
        })
        self.assertFalse(any(item[0] == "organization" for item in items))
        self.assertTrue(any(item[0] == "patent" for item in items))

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

    def test_legal_suffix_alias_candidates_are_review_only(self):
        candidates = suggest_organization_alias_candidates([
            ("organization:novacell-inc", "NovaCell Inc."),
            ("organization:novacell-ltd", "NovaCell Ltd"),
            ("organization:other-therapeutics", "Other Therapeutics"),
        ])
        self.assertEqual(len(candidates), 1)
        candidate = candidates[0]
        self.assertEqual(candidate["match_key"], "novacell")
        self.assertEqual(candidate["matching_rule"],
                         "exact-name-core-after-terminal-legal-suffix")
        self.assertNotIn("canonical_entity_key", candidate)

    def test_alias_candidate_insert_includes_pending_review_value(self):
        candidates = suggest_organization_alias_candidates([
            ("organization:novacell-inc", "NovaCell Inc."),
            ("organization:novacell-ltd", "NovaCell Ltd"),
        ])
        values = alias_candidate_values(candidates)
        self.assertEqual(len(values[0]), 7)
        self.assertEqual(values[0][-1], "pending_review")

    def test_different_company_cores_are_not_matched(self):
        candidates = suggest_organization_alias_candidates([
            ("organization:novacell", "NovaCell"),
            ("organization:novacell-therapeutics", "NovaCell Therapeutics"),
        ])
        self.assertEqual(candidates, [])

    def test_short_names_are_not_automatically_suggested(self):
        self.assertEqual(organization_match_key("A.G."), "")
        self.assertEqual(suggest_organization_alias_candidates([
            ("organization:abc-ag", "ABC AG"),
            ("organization:abc-ltd", "ABC Ltd"),
        ]), [])

    def test_normalization(self):
        self.assertEqual(normalize_key("  CAR-T / Therapy "), "car-t-therapy")

    def test_long_entity_names_do_not_collide_after_length_guard(self):
        prefix = "A" * 190
        first = normalize_key(prefix + " company one")
        second = normalize_key(prefix + " company two")
        self.assertNotEqual(first, second)
        self.assertLessEqual(len(first), 180)
        self.assertLessEqual(len(second), 180)
        self.assertEqual(first, normalize_key(prefix + " company one"))

    def test_180_character_normalized_key_is_preserved(self):
        value = "A" * 180
        self.assertEqual(normalize_key(value), "a" * 180)

    def test_181_character_normalized_key_is_hashed_to_exact_limit(self):
        value = "A" * 181
        result = normalize_key(value)
        self.assertEqual(len(result), 180)
        self.assertNotEqual(result, "a" * 180)
        self.assertEqual(result, normalize_key(value))

    def test_unicode_compatibility_forms_normalize_to_same_key(self):
        self.assertEqual(normalize_key("ＡＢＣ Therapeutics"), normalize_key("ABC Therapeutics"))

    def test_long_organization_names_keep_terminal_legal_suffix_matching(self):
        prefix = "A" * 190 + " Therapeutics"
        self.assertEqual(
            organization_match_key(prefix + " Ltd"),
            organization_match_key(prefix + " Inc"),
        )
        candidates = suggest_organization_alias_candidates([
            ("organization:" + normalize_key(prefix + " Ltd"), prefix + " Ltd"),
            ("organization:" + normalize_key(prefix + " Inc"), prefix + " Inc"),
        ])
        self.assertEqual(len(candidates), 1)
        self.assertTrue(candidates[0]["match_key"].endswith("therapeutics"))


if __name__ == "__main__":
    unittest.main()
