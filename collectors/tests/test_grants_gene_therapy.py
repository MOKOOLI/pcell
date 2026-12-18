import grants_gov


def test_grants_gov_relevance_includes_aav_and_genome_editing():
    assert grants_gov._relevant("AAV vector gene replacement program")
    assert grants_gov._relevant("CRISPR genome editing platform")


def test_grants_gov_keeps_unrelated_research_out():
    assert not grants_gov._relevant("Quantum computing research")



def test_grants_opportunity_bridge_requires_direct_cgt_evidence():
    record = {
        "title_en": "CAR-T cell therapy research grant",
        "summary_en": "Funding for clinical development of engineered CAR-T cells.",
        "original_url": "https://www.grants.gov/search-results-detail/123",
        "external_id": "GRANTSGOV:123",
        "tags": ["grant-opportunity", "opportunity-status:posted", "tech:car-t"],
        "modalities": ["CAR-T"],
        "deadline": "2099-12-31",
        "funding_amount": 1000000,
        "funding_currency": "USD",
        "organization": "National Institutes of Health",
    }
    payload = grants_gov._opportunity_payload(record)
    assert payload is not None
    assert payload["source_key"] == "grants_gov"
    assert payload["opportunity_type"] == "grant"


def test_grants_opportunity_bridge_rejects_unrelated_or_expired_records():
    generic = {
        "title_en": "Organoid imaging platform",
        "summary_en": "A general biotechnology grant for organoid imaging.",
        "original_url": "https://www.grants.gov/search-results-detail/456",
        "external_id": "GRANTSGOV:456",
        "tags": ["grant-opportunity", "opportunity-status:posted"],
        "modalities": ["Organoid"],
        "deadline": "2099-12-31",
    }
    assert grants_gov._opportunity_payload(generic) is None
    expired = {
        **generic,
        "title_en": "CAR-T cell therapy grant",
        "summary_en": "Funding for CAR-T cell therapy clinical development.",
        "modalities": ["CAR-T"],
        "deadline": "2020-01-01",
    }
    assert grants_gov._opportunity_payload(expired) is None



def test_grants_gov_search_pages_rotate_without_a_schema_migration():
    assert grants_gov._search_start_record(0) == 0
    assert grants_gov._search_start_record(1) == 0
    assert grants_gov._search_start_record(2) == 100
    assert grants_gov._search_start_record(3) == 200
    assert grants_gov._search_start_record(11) == 0


def test_grants_gov_search_passes_requested_offset_to_public_api():
    class Response:
        def raise_for_status(self):
            return None

        def json(self):
            return {"data": {"oppHits": [{"id": "123"}]}}

    class Session:
        def __init__(self):
            self.payload = None

        def post(self, url, json, **kwargs):
            self.payload = json
            return Response()

    session = Session()
    hits = grants_gov._search(session, "cell therapy", start_record=200)
    assert hits == [{"id": "123"}]
    assert session.payload["startRecordNum"] == 200
    assert session.payload["rows"] == grants_gov.PAGE_SIZE
