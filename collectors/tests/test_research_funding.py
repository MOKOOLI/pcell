import research_funding


def test_nih_record_keeps_award_as_awarded_funding():
    item = research_funding._nih_record({
        "ProjectTitle": "CAR-T cell therapy manufacturing research",
        "AbstractText": "Study of engineered immune cells.",
        "ApplId": 123456,
        "ProjectNum": "R01-ABC",
        "OrgName": "Example University",
        "OrgCountry": "UNITED STATES",
        "FiscalYear": 2026,
        "AwardAmount": 250000,
        "ProjectStartDate": "2026-01-01",
        "ProjectEndDate": "2027-12-31",
    })
    assert item is not None
    assert item["external_id"] == "NIH-REPORTER:123456"
    assert item["source_confidence"] == "primary_registry_record"
    assert "not an open funding call" in item["summary_en"]


def test_nih_record_rejects_unrelated_award():
    assert research_funding._nih_record({
        "ProjectTitle": "Unrelated astronomy project",
        "ApplId": 123,
    }) is None


def test_grist_record_uses_queryable_grant_identifier():
    item = research_funding._grist_record({
        "Title": "Mesenchymal stromal cell therapy research",
        "Id": "GRANT-123",
        "Funder": "Example Funder",
        "StartDate": "2025-01-01",
        "EndDate": "2027-01-01",
    }, 'kw:"cell therapy"')
    assert item is not None
    assert item["external_id"] == "EUROPEPMC-GRIST:GRANT-123"
    assert "gid%3AGRANT-123" in item["original_url"]


def test_grist_rows_accepts_nested_results():
    assert research_funding._grist_rows({"resultList": [{"Id": "1"}]}) == [{"Id": "1"}]
