import unittest

from collectors.taxonomy import (
    classify, CELL_MODALITIES, GENE_MODALITIES, GENE_EDITING_MODALITIES, therapy_class_tags,
)


class GeneTherapyTaxonomyTests(unittest.TestCase):
    def test_recognizes_core_gene_therapy_platforms(self):
        examples = {
            "Gene therapy": "Phase 1 gene therapy clinical trial for inherited disease",
            "AAV vector": "AAV vector-mediated gene transfer in vivo",
            "Lentiviral vector": "Lentiviral vector gene therapy for hematologic disease",
            "Retroviral vector": "Retroviral vector-based gene transfer",
            "Adenoviral vector": "Adenoviral vector gene delivery",
            "Non-viral delivery": "Non-viral gene delivery using lipid nanoparticles",
            "CRISPR": "CRISPR-Cas9 genome editing clinical study",
            "Base editing": "In vivo base editing therapeutic program",
            "Prime editing": "Prime editing for correction of a pathogenic variant",
            "Genome editing": "Zinc finger nuclease genome editing platform",
            "Gene replacement": "Gene replacement therapy for a monogenic disorder",
            "Gene silencing": "RNA interference gene silencing therapeutic study",
        }
        for expected, text in examples.items():
            with self.subTest(modality=expected):
                result = classify(text)
                self.assertTrue(result["relevant"])
                self.assertIn(expected, result["technologies"])
        with self.subTest(modality="Non-viral delivery (unhyphenated)"):
            result = classify("Nonviral gene delivery in vivo")
            self.assertTrue(result["relevant"])
            self.assertIn("Non-viral delivery", result["technologies"])

    def test_gene_only_studies_are_relevant_without_cell_therapy_terms(self):
        result = classify("AAV-mediated gene therapy Phase 1 clinical trial")
        self.assertTrue(result["relevant"])
        self.assertIn("Gene therapy", result["technologies"])
        self.assertIn("AAV vector", result["technologies"])
        self.assertFalse(any(name in CELL_MODALITIES for name in result["technologies"]))
        self.assertTrue(any(name in GENE_MODALITIES for name in result["technologies"]))
        self.assertEqual(therapy_class_tags(result["technologies"]), ["gene-therapy"])

    def test_combined_cell_and_gene_platform_can_receive_both_classes(self):
        result = classify("Gene-modified CAR-T cells using lentiviral vector engineering")
        self.assertTrue(result["relevant"])
        self.assertIn("CAR-T", result["technologies"])
        self.assertIn("Gene-modified cell", result["technologies"])
        self.assertIn("Lentiviral vector", result["technologies"])
        self.assertEqual(
            therapy_class_tags(result["technologies"]),
            ["cell-therapy", "gene-therapy"],
        )

    def test_gene_editing_is_distinct_from_gene_therapy_class(self):
        result = classify("CRISPR genome editing for therapeutic gene correction")
        self.assertTrue(result["relevant"])
        self.assertTrue(any(name in GENE_EDITING_MODALITIES for name in result["technologies"]))
        self.assertEqual(therapy_class_tags(result["technologies"]), ["gene-editing"])

    def test_does_not_promote_generic_genetics_to_gene_therapy(self):
        self.assertFalse(classify("Genetic association study of inherited disease")["relevant"])

    def test_keeps_irrelevant_cell_and_network_content_excluded(self):
        self.assertFalse(classify("New mobile cell phone network announced")["relevant"])


if __name__ == "__main__":
    unittest.main()
