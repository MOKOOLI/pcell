import funding_radar


def test_funding_radar_discovers_gene_editing_financing():
    assert funding_radar._relevant("AAV gene therapy company financing")
    assert funding_radar._relevant("CRISPR genome editing platform")


def test_funding_round_receives_gene_therapy_technology_tags():
    record = funding_radar._round_record({
        "company": "Example Gene Medicine",
        "sector": "AAV gene therapy",
        "description": "Developing an AAV vector for gene replacement.",
        "date": "2026-11-01",
        "citation": {"url": "https://example.org/funding", "publisher": "Example News"},
    })
    assert record is not None
    assert "gene-therapy" in record["tags"]
    assert "tech:aav-vector" in record["tags"]
