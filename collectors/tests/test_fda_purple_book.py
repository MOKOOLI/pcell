import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import fda_purple_book


def test_latest_csv_link_selects_newest_month():
    html = """
    <a href="/drugsatfda_docs/PurpleBook/2026/purplebook-search-January-data-download.csv">Jan</a>
    <a href="/drugsatfda_docs/PurpleBook/2026/purplebook-search-October-data-download.csv">Oct</a>
    <a href="/drugsatfda_docs/PurpleBook/2025/purplebook-search-December-data-download.csv">Dec</a>
    """
    assert fda_purple_book._latest_csv_url(html).endswith(
        "purplebook-search-October-data-download.csv"
    )


def test_csv_parser_keeps_known_cell_gene_therapy_product():
    csv_text = (
        "Proprietary Name,Proper Name,Applicant,BLA Number,Product Number,"
        "Center,Approval Date,Route of Administration\n"
        "Yescarta,axicabtagene ciloleucel,Kite Pharma,125643,1,CBER,10/18/2017,IV\n"
        "Unrelated vaccine,Example antigen,Example Inc,111111,1,CBER,01/01/2020,IM\n"
    )
    items = fda_purple_book.parse_purple_book_csv(
        csv_text, "https://example.test/purplebook.csv"
    )
    assert len(items) == 1
    assert items[0]["title_en"] == "Yescarta"
    assert items[0]["external_id"].startswith("FDA-PURPLE-BOOK:")
    assert "evidence-tier:primary" in items[0]["tags"]


def test_csv_parser_matches_explicit_gene_therapy_terms():
    csv_text = (
        "Proprietary Name,Proper Name,Applicant,BLA Number,Center,Approval Date\n"
        "ExampleGeneTx,AAV gene therapy,Example Bio,765432,CBER,2024-01-02\n"
    )
    items = fda_purple_book.parse_purple_book_csv(
        csv_text, "https://example.test/purplebook.csv"
    )
    assert len(items) == 1
    assert items[0]["published_at"] == "2024-01-02"


def test_csv_parser_ignores_unrelated_products():
    csv_text = (
        "Proprietary Name,Proper Name,Applicant,BLA Number,Center\n"
        "Example monoclonal antibody,example mAb,Example Inc,111111,CDER\n"
    )
    assert fda_purple_book.parse_purple_book_csv(
        csv_text, "https://example.test/purplebook.csv"
    ) == []


def test_product_identity_is_stable_across_monthly_csv_files():
    csv_text = (
        "Proprietary Name,Proper Name,Applicant,BLA Number,Product Number,Center\\n"
        "Yescarta,axicabtagene ciloleucel,Kite Pharma,125643,1,CBER\\n"
    )
    jan = fda_purple_book.parse_purple_book_csv(csv_text, "https://example.test/january.csv")
    feb = fda_purple_book.parse_purple_book_csv(csv_text, "https://example.test/february.csv")
    assert jan[0]["original_url"] == feb[0]["original_url"]
    assert "january.csv" in jan[0]["summary_en"]
    assert "february.csv" in feb[0]["summary_en"]
