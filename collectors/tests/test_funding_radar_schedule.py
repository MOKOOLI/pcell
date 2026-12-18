from datetime import date

from funding_radar import _should_run_today, SEARCH_TERMS, CAPITAL_EVENT_TYPES, MAX_RECORDS_PER_ENDPOINT


def test_fundingdata_default_schedule_remains_weekly_on_monday():
    assert _should_run_today(today=date(2026, 12, 21), manual=False)
    assert not _should_run_today(today=date(2026, 12, 18), manual=False)


def test_confirmed_manual_sync_can_run_outside_weekly_schedule():
    assert _should_run_today(today=date(2026, 12, 18), manual=True)


def test_manual_sync_retains_bounded_free_plan_record_cap():
    assert len(SEARCH_TERMS) == 26
    assert len(CAPITAL_EVENT_TYPES) == 5
    assert MAX_RECORDS_PER_ENDPOINT == 5
    assert MAX_RECORDS_PER_ENDPOINT * (len(SEARCH_TERMS) + len(CAPITAL_EVENT_TYPES)) == 155
    assert len(set(SEARCH_TERMS)) == len(SEARCH_TERMS)
    assert {"CAR-NK", "TCR-T", "NK cell therapy", "mesenchymal stromal cell", "allogeneic cell therapy"}.issubset(set(SEARCH_TERMS))
