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


def test_nih_aav_gene_therapy_award_is_discovered_and_tagged():
    item = research_funding._nih_record({
        "ProjectTitle": "AAV gene therapy for an inherited disorder",
        "AbstractText": "Development of an adeno-associated virus vector.",
        "ApplId": 789,
        "OrgName": "Example Institute",
    })
    assert item is not None
    assert "gene-therapy" in item["tags"]
    assert "tech:aav-vector" in item["tags"]


def test_grist_crispr_award_is_discovered_and_tagged():
    item = research_funding._grist_record({
        "Title": "CRISPR genome editing for therapeutic gene correction",
        "Id": "GRANT-CRISPR-1",
    }, 'kw:CRISPR "genome editing"')
    assert item is not None
    assert "gene-editing" in item["tags"]
    assert "gene-therapy" not in item["tags"]
    assert "tech:crispr" in item["tags"]
    assert "tech:genome-editing" in item["tags"]


def test_grist_retries_non_json_gateway_response():
    class Response:
        def __init__(self, good):
            self.status_code = 200
            self.headers = {"Content-Type": "text/html" if not good else "application/json"}
            self.content = (
                b"<html>temporary gateway error</html>"
                if not good else b'{"resultList":[{"Title":"CAR-T cell therapy award","Id":"G-1"}]}'
            )
            self.text = self.content.decode("utf-8")
            self.good = good

        def raise_for_status(self):
            return None

        def json(self):
            if not self.good:
                raise ValueError("Expecting value")
            return {"resultList": [{"Title": "CAR-T cell therapy award", "Id": "G-1"}]}

    class Session:
        def __init__(self):
            self.calls = 0

        def get(self, *args, **kwargs):
            self.calls += 1
            return Response(self.calls > 1)

    session = Session()
    payload = research_funding._grist_get_json(
        "https://example.test/grist", {}, session=session, sleep=lambda _: None
    )
    assert payload["resultList"][0]["Id"] == "G-1"
    assert session.calls == 2


def test_grist_continues_after_one_query_fails(monkeypatch):
    calls = []

    def fake_get_json(url, params, session=None):
        calls.append(url)
        if len(calls) == 1:
            raise ValueError("temporary upstream HTML response")
        return {"resultList": [{"Title": "CAR-T cell therapy award", "Id": f"G-{len(calls)}"}]}

    monkeypatch.setattr(research_funding, "_grist_get_json", fake_get_json)
    monkeypatch.setattr(research_funding.time, "sleep", lambda _: None)
    rows = research_funding.fetch_grist(session=object())
    assert len(calls) == 7
    assert len(rows) == 6
    assert all(row["source_name"] == "Europe PMC GRIST" for row in rows)


def test_grist_fails_only_when_all_queries_fail(monkeypatch):
    def fail(*args, **kwargs):
        raise ValueError("upstream unavailable")

    monkeypatch.setattr(research_funding, "_grist_get_json", fail)
    monkeypatch.setattr(research_funding.time, "sleep", lambda _: None)
    import pytest
    with pytest.raises(RuntimeError, match="All Europe PMC GRIST queries failed"):
        research_funding.fetch_grist(session=object())



def test_grist_parses_xml_response_with_namespaced_elements():
    class XMLResponse:
        status_code = 200
        headers = {"Content-Type": "application/xml; charset=utf-8"}
        text = ""
        content = b"""<?xml version="1.0" encoding="UTF-8"?>
        <grants xmlns="https://www.ebi.ac.uk/europepmc/grist">
          <resultList>
            <result><Title>CAR-T cell therapy grant</Title><Id>G-XML-1</Id></result>
            <result><Title>AAV gene therapy award</Title><Id>G-XML-2</Id></result>
          </resultList>
        </grants>"""

    payload = research_funding._parse_grist_payload(XMLResponse())
    rows = research_funding._grist_rows(payload)
    assert len(rows) == 2
    assert rows[0]["Title"] == "CAR-T cell therapy grant"
    assert rows[1]["Id"] == "G-XML-2"


def test_grist_rejects_malformed_xml_without_leaking_body():
    class XMLResponse:
        status_code = 200
        headers = {"Content-Type": "application/xml"}
        text = "<grants><result>"
        content = text.encode()

    import pytest
    with pytest.raises(ValueError, match="malformed XML"):
        research_funding._parse_grist_payload(XMLResponse())
