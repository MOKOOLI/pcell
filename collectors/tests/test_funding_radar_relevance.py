from funding_radar import _round_record


def _round(**overrides):
    row = {
        "company": "Example Therapeutics",
        "sector": "BioTech",
        "description": "",
        "citation": {
            "url": "https://publisher.example/financing",
            "publisher": "Example Business Wire",
        },
        "date": "2026-12-01",
        "stage": "Series A",
        "amountUSD": 100000000,
        "investors": ["CRISPR Therapeutics", "Versant Ventures"],
        "leadInvestors": ["Versant Ventures"],
        "id": "round-123",
        "companyId": "example-therapeutics",
    }
    row.update(overrides)
    return row


def test_investor_name_alone_cannot_make_generic_biotech_a_cgt_company():
    assert _round_record(_round()) is None


def test_seawolf_is_classified_from_curated_company_therapy_context_not_investor_names():
    result = _round_record(_round(company="Seawolf Therapeutics"))
    assert result is not None
    assert "gene-therapy" in result["tags"]
    assert "tech:gene-therapy" in result["tags"]
    assert "tech:non-viral-delivery" in result["tags"]
    assert "gene-editing" not in result["tags"]
    assert "tech:crispr" not in result["tags"]
    assert "investor-mention:CRISPR Therapeutics" in result["tags"]
    assert "curated-cgt-company-context" in result["tags"]
    assert "therapeutic transgenes" in result["summary_en"]
    assert "fiercebiotech.com" in result["summary_en"]


def test_explicit_company_description_still_qualifies_without_investor_contamination():
    result = _round_record(_round(
        company="New Cell Therapeutics",
        description="Develops autologous CAR-T cell therapy for relapsed leukemia.",
    ))
    assert result is not None
    assert "cell-therapy" in result["tags"]
    assert "tech:car-t" in result["tags"]
    assert "gene-editing" not in result["tags"]
    assert "tech:crispr" not in result["tags"]



def test_seawolf_curated_investor_evidence_completes_names_and_qualifies_combined_round():
    result = _round_record(_round(company="Seawolf Therapeutics"))
    assert result is not None
    assert "Seed + Series A (combined; split undisclosed)" in result["title_en"]
    assert "across seed and Series A" in result["summary_en"]
    assert "Curated investor evidence: https://www.businesswire.com/" in result["summary_en"]
    expected = {
        "Versant Ventures",
        "MPM BioImpact",
        "Novartis Venture Fund",
        "Eli Lilly and Company",
        "CRISPR Therapeutics AG",
        "Sixty Degree Capital",
        "Alexandria Venture Investments",
        "Pathway to Cures",
    }
    investor_tags = {
        tag.removeprefix("investor-mention:")
        for tag in result["tags"]
        if tag.startswith("investor-mention:")
    }
    assert expected.issubset(investor_tags)
    assert "financing-stage:Seed + Series A (combined; split undisclosed)" in result["tags"]
    assert "financing-stage:Series A" not in result["tags"]
