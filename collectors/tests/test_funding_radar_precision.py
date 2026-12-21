"""FundingData CGT admission and announcement-date regression tests."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import funding_radar


def test_generic_biotechnology_company_is_not_a_cgt_funding_candidate():
    assert funding_radar._relevant("A biotechnology company raising a Series A round") is False
    assert funding_radar._round_record({
        "company": "Generic Bio Inc",
        "sector": "Biotechnology",
        "description": "A platform company developing broad life-science tools.",
        "citation": {"url": "https://example.org/round", "publisher": "Example"},
        "investors": ["Example Ventures"],
    }) is None


def test_explicit_car_t_financing_candidate_preserves_named_investors():
    record = funding_radar._round_record({
        "company": "CAR-T Therapeutics",
        "sector": "Cell therapy",
        "description": "Clinical development of autologous CAR-T cell therapy.",
        "date": "2026-11-02",
        "citation": {"url": "https://example.org/round", "publisher": "Example"},
        "investors": ["Example Ventures"],
        "leadInvestors": ["Lead Capital"],
    })
    assert record is not None
    assert "investor-mention:Example Ventures" in record["tags"]
    assert "investor-mention:Lead Capital" in record["tags"]
    assert "lead-investor:Lead Capital" in record["tags"]
    assert "lead-investor:Example Ventures" not in record["tags"]
    assert record["published_at"].isoformat().startswith("2026-11-02")


def test_first_seen_timestamp_is_not_misrepresented_as_announcement_date():
    record = funding_radar._round_record({
        "company": "CAR-T Therapeutics",
        "description": "Clinical development of CAR-T cell therapy.",
        "firstSeenAt": "2026-12-10T12:00:00Z",
        "citation": {"url": "https://example.org/round", "publisher": "Example"},
    })
    assert record is not None
    assert record["published_at"] is None


def test_invalid_or_future_announcement_date_is_not_published_as_a_date():
    assert funding_radar._announcement_timestamp("not-a-date") is None
    assert funding_radar._announcement_timestamp("2099-01-01") is None
    assert funding_radar._announcement_timestamp(None) is None


def test_valid_iso_announcement_date_is_preserved():
    value = funding_radar._announcement_timestamp("2026-12-17T10:30:00Z")
    assert value is not None
    assert value.isoformat() == "2026-12-17T10:30:00+00:00"
