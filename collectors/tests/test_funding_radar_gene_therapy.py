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


def test_fundingdata_free_tier_weekly_record_cap():
    # 26 modality-specific round queries + 5 event queries, each capped at 5 rows.
    assert len(funding_radar.SEARCH_TERMS) == 26
    assert len(funding_radar.CAPITAL_EVENT_TYPES) == 5
    assert funding_radar.MAX_RECORDS_PER_ENDPOINT == 5
    assert funding_radar.MAX_RECORDS_PER_ENDPOINT * (
        len(funding_radar.SEARCH_TERMS) + len(funding_radar.CAPITAL_EVENT_TYPES)
    ) == 155
