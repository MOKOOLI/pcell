import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import funding_radar


def _event(event_type):
    return funding_radar._event_record({
        "company": "Example Cell Therapy",
        "sector": "Cell therapy",
        "description": "Clinical development of CAR-T cell therapy.",
        "title": f"Example Cell Therapy {event_type}",
        "citation": {"url": "https://example.org/event", "publisher": "Example Publisher"},
        "investors": ["Example Ventures"],
    }, event_type)


def test_grant_event_is_not_mislabeled_as_financing():
    record = _event("grant")
    assert record is not None
    assert "event-type:grant-award" in record["tags"]
    assert "event-class:grant" in record["tags"]
    assert "funding-award" in record["tags"]
    assert "event-type:financing" not in record["tags"]


def test_acquisition_event_uses_merger_acquisition_type():
    record = _event("acquisition")
    assert record is not None
    assert "event-type:merger_acquisition" in record["tags"]
    assert "event-class:acquisition" in record["tags"]


def test_fund_close_and_ipo_remain_financing_events_with_specific_classes():
    fund_close = _event("fund_close")
    ipo = _event("ipo")
    assert "event-type:financing" in fund_close["tags"]
    assert "event-class:fund_close" in fund_close["tags"]
    assert "event-type:financing" in ipo["tags"]
    assert "event-class:ipo" in ipo["tags"]
