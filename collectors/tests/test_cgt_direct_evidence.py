from collectors.taxonomy import is_cgt_direct_evidence


def test_direct_cell_and_gene_therapy_terms_are_accepted():
    for value in (
        "CAR-T cell therapy clinical trial",
        "AAV vector gene therapy",
        "TCR-T engineered T cells",
        "TIL therapy clinical trial",
        "CAR-NK cell therapy",
        "mesenchymal stromal cell therapy",
        "lentiviral vector gene modification",
        "CRISPR genome editing",
    ):
        assert is_cgt_direct_evidence(value), value


def test_generic_biotech_and_organoid_mentions_are_rejected():
    for value in (
        "General biotechnology platform",
        "Organoid imaging and tissue engineering",
        "Stem cell biology textbook",
        "Cell line authentication",
        "Cell phone network research",
        "Exosome therapy for solid tumors",
        "Extracellular vesicle treatment",
    ):
        assert not is_cgt_direct_evidence(value), value
