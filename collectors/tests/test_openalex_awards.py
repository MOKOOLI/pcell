from datetime import datetime, timezone

import openalex_awards as collector


def _award(**overrides):
    record = {
        "id": "https://openalex.org/G1234567890",
        "display_name": "CAR-T cell therapy manufacturing and clinical translation",
        "description": "Research award supporting engineered CAR T-cell manufacturing and clinical translation.",
        "funder": {
            "id": "https://openalex.org/F4320306076",
            "display_name": "National Institutes of Health",
        },
        "funder_award_id": "R01-ABC-123",
        "funder_scheme": "Research Project Grant",
        "funding_type": "research",
        "amount": 1250000,
        "currency": "USD",
        "start_date": "2025-01-01",
        "end_date": "2028-12-31",
        "landing_page_url": "https://reporter.nih.gov/project-details/123456",
        "doi": "https://doi.org/10.3030/123456",
        "institution_awarded": [{"display_name": "Example University"}],
        "recipients": [{"display_name": "Example Research Hospital"}],
        "lead_investigator": {"display_name": "Dr Example"},
        "funded_outputs_count": 8,
        "provenance": "nih_exporter",
        "updated_date": "2026-12-10T00:00:00Z",
    }
    record.update(overrides)
    return record


def test_award_record_keeps_funder_amount_period_and_provenance():
    result = collector._record(_award())
    assert result is not None
    assert result["external_id"] == "G1234567890"
    assert result["original_url"] == "https://openalex.org/G1234567890"
    assert result["source_type"] == "industry_news"
    assert result["published_at"] is None
    assert result["company"] is None
    assert "National Institutes of Health" in result["summary_en"]
    assert "R01-ABC-123" in result["summary_en"]
    assert "1,250,000 USD" in result["summary_en"]
    assert "2025-01-01–2028-12-31" in result["summary_en"]
    assert "nih_exporter" in result["summary_en"]
    assert "funding-award" in result["tags"]
    assert "funder-mention:National Institutes of Health" in result["tags"]
    assert "event-type:grant-award" in result["tags"]


def test_awarded_grant_is_not_misrepresented_as_an_open_call_or_deadline():
    result = collector._record(_award())
    assert result is not None
    assert "deadline" not in result
    assert result["published_at"] is None
    assert "not an open application call" in result["summary_en"]


def test_generic_biotech_awards_are_rejected_without_cgt_evidence():
    assert collector._record(_award(
        display_name="General biotechnology research platform",
        description="Research on generic biotech software and laboratory operations.",
    )) is None


def test_missing_title_can_use_description_only_when_cgt_is_explicit():
    result = collector._record(_award(
        display_name=None,
        description="Funding for AAV vector gene therapy and clinical translation.",
    ))
    assert result is not None
    assert result["title_en"] == "CGT-related research award G1234567890"


def test_invalid_award_id_and_unsafe_landing_page_are_not_used_as_record_keys():
    assert collector._record(_award(id="https://example.com/G1234567890")) is None
    result = collector._record(_award(landing_page_url="javascript:alert(1)"))
    assert result is not None
    assert "Funder landing page:" not in result["summary_en"]
    assert result["original_url"] == "https://openalex.org/G1234567890"


def test_search_uses_bounded_page_size_and_selected_fields():
    class Response:
        status_code = 200
        headers = {}

        def raise_for_status(self):
            return None

        def json(self):
            return {"results": [_award()]}

    class Session:
        def __init__(self):
            self.call = None

        def get(self, url, **kwargs):
            self.call = (url, kwargs)
            return Response()

    session = Session()
    rows = collector._search(session, "CAR-T", api_key="test-key")
    assert len(rows) == 1
    url, kwargs = session.call
    assert url.endswith("/awards")
    assert kwargs["params"]["per-page"] == collector.PAGE_SIZE
    assert kwargs["params"]["api_key"] == "test-key"
    assert "funder_award_id" in kwargs["params"]["select"]
    assert kwargs["timeout"] == 25



def test_run_skips_cleanly_when_openalex_key_is_not_configured(monkeypatch):
    monkeypatch.delenv("OPENALEX_API_KEY", raising=False)
    calls = []
    monkeypatch.setattr(
        collector, "record_provider_run",
        lambda *args, **kwargs: calls.append((args, kwargs)),
    )
    monkeypatch.setattr(
        collector.requests, "Session",
        lambda: (_ for _ in ()).throw(AssertionError("API must not be called without a key")),
    )
    collector.run()
    assert len(calls) == 1
    assert calls[0][0][0:2] == ("OpenAlex Awards", "skipped")
