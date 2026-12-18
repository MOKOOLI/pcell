import unittest
from collectors.taxonomy import classify, classify_events, is_direct_therapeutic_cgt_evidence

class TaxonomyTests(unittest.TestCase):
    def test_distinguishes_cell_therapy_modalities(self):
        result = classify("Phase 2 CAR-T and TCR-T clinical trial in relapsed lymphoma")
        self.assertTrue(result["relevant"])
        self.assertIn("CAR-T", result["technologies"])
        self.assertIn("TCR-T", result["technologies"])
        self.assertIn(result["importance"], {"medium", "high"})

    def test_captures_regenerative_and_nk_topics(self):
        result = classify("Mesenchymal stromal cells and natural killer cell therapy")
        self.assertIn("MSC", result["technologies"])
        self.assertIn("NK", result["technologies"])

    def test_strict_therapeutic_gate_rejects_generic_gene_editing(self):
        self.assertFalse(is_direct_therapeutic_cgt_evidence(
            "CRISPR genome editing to improve wheat traits and agricultural productivity"
        ))
        self.assertFalse(is_direct_therapeutic_cgt_evidence(
            "CRISPR-based RNA editing in zebrafish disease models"
        ))
        self.assertFalse(is_direct_therapeutic_cgt_evidence(
            "Methods for improving stem cell culture"
        ))

    def test_strict_therapeutic_gate_accepts_cell_and_gene_therapy(self):
        self.assertTrue(is_direct_therapeutic_cgt_evidence(
            "Engineered CAR-T cell therapy for relapsed lymphoma"
        ))
        self.assertTrue(is_direct_therapeutic_cgt_evidence(
            "AAV-mediated gene therapy for hemophilia"
        ))
        self.assertTrue(is_direct_therapeutic_cgt_evidence(
            "CRISPR correction of a pathogenic variant for treatment of sickle cell disease"
        ))

    def test_detects_breaking_candidate_events(self):
        result = classify_events("FDA places CAR-T clinical trial on clinical hold after safety signal")
        self.assertTrue(result["breaking_candidate"])
        self.assertIn("clinical-hold", result["event_types"])
        self.assertIn("safety-signal", result["event_types"])

    def test_detects_financing_and_manufacturing_without_breaking_flag(self):
        result = classify_events("Company announces Series B financing and new GMP manufacturing facility")
        self.assertIn("financing-or-ma", result["event_types"])
        self.assertIn("manufacturing", result["event_types"])
        self.assertFalse(result["breaking_candidate"])

    def test_does_not_confuse_research_grants_with_company_financing(self):
        result = classify_events("NIH awards a research grant for a cell therapy study")
        self.assertNotIn("financing", result["event_types"])

    def test_classifies_financing_partnership_merger_and_licensing_separately(self):
        examples = {
            "financing": "Company announces a $40 million Series A financing round",
            "partnership": "Company announces a strategic collaboration agreement with a partner",
            "merger_acquisition": "Company to acquire a gene therapy developer",
            "licensing": "Company signs an exclusive licensing agreement",
        }
        for expected, text in examples.items():
            with self.subTest(event=expected):
                self.assertIn(expected, classify_events(text)["event_types"])

    def test_covers_modalities_missing_from_core_relevance_gate(self):
        examples = {
            "Treg": "Regulatory T cell therapy clinical study",
            "Gamma-delta T": "Gamma delta T cell clinical trial",
            "Dendritic cell": "Dendritic cell vaccine clinical trial",
        }
        for expected, text in examples.items():
            with self.subTest(modality=expected):
                result = classify(text)
                self.assertTrue(result["relevant"])
                self.assertIn(expected, result["technologies"])

    def test_excludes_cell_free_exosome_and_ev_only_records(self):
        for text in (
            "Extracellular vesicle therapy clinical study",
            "Exosome therapy for solid tumors",
        ):
            with self.subTest(text=text):
                result = classify(text)
                self.assertFalse(result["relevant"])
                self.assertNotIn("Exosome / EV", result["technologies"])

    def test_rejects_unrelated_cell_mentions(self):
        self.assertFalse(classify("New mobile cell phone network announced")["relevant"])

if __name__ == "__main__":
    unittest.main()
