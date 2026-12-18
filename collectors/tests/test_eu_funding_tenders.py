from datetime import datetime, timezone

import eu_funding_tenders as collector


def _result(title="CAR-T cell therapy manufacturing grant", description="Funding for clinical development of engineered CAR-T cells.", deadline="2099-12-31T00:00:00.000+0100"):
    return {
        "reference": "SEDIA-REF-123",
        "url": "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/topic-details/HORIZON-CGT-01",
        "metadata": {
            "title": [title],
            "description": [description],
            "deadlineDate": [deadline],
            "callIdentifier": ["HORIZON-CGT-01"],
            "status": ["Open"],
            "caName": ["European Commission"],
            "euContributionAmount": ["2500000"],
        },
    }


def test_extracts_cgt_call_with_primary_source_and_deadline():
    record = collector._record(_result(), now=datetime(2026, 12, 17, tzinfo=timezone.utc))
    assert record is not None
    assert record["opportunity_type"] == "grant"
    assert record["source_key"] == "eu_funding_tenders"
    assert record["external_id"] == "SEDIA-REF-123"
    assert record["funding_currency"] == "EUR"
    assert record["funding_amount"] == 2500000
    assert record["modalities"]


def test_rejects_generic_biotech_and_organoid_only_calls():
    generic = _result("Organoid platform research grant", "Funding for organoid imaging and general biotechnology.")
    assert collector._record(generic) is None


def test_rejects_expired_calls():
    expired = _result(deadline="2020-01-01")
    assert collector._record(expired, now=datetime(2026, 12, 17, tzinfo=timezone.utc)) is None


def test_untrusted_source_url_is_replaced_by_official_portal_link():
    unsafe = _result()
    unsafe["url"] = "https://example.com/funding-call"
    record = collector._record(unsafe, now=datetime(2026, 12, 17, tzinfo=timezone.utc))
    assert record is not None
    assert record["source_url"].startswith(
        "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/topic-details/"
    )
    assert "example.com" not in record["source_url"]


def test_search_uses_public_multipart_api_and_bounded_page_size():
    class Response:
        def raise_for_status(self):
            return None

        def json(self):
            return {"totalResults": 1, "results": [_result()]}

    class Session:
        def __init__(self):
            self.kwargs = None

        def post(self, url, **kwargs):
            self.kwargs = {"url": url, **kwargs}
            return Response()

    session = Session()
    results = collector._search(session, "CAR-T")
    assert len(results) == 1
    assert session.kwargs["params"]["apiKey"] == "SEDIA"
    assert session.kwargs["params"]["pageSize"] == str(collector.PAGE_SIZE)
    assert set(session.kwargs["files"]) == {"query", "languages", "displayLanguage"}
    assert "Content-Type" not in session.kwargs["headers"]
