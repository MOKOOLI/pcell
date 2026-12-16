import sys
import unittest
from io import BytesIO
from pathlib import Path

from openpyxl import Workbook

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ema_article57 import DATA_URL, parse_workbook


def workbook_bytes(rows, sheet_name="Products"):
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = sheet_name
    for row in rows:
        sheet.append(row)
    buffer = BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


class EmaArticle57ParserTests(unittest.TestCase):
    def test_discovers_header_after_metadata_rows_and_extracts_candidate(self):
        content = workbook_bytes([
            ["EMA Article 57 dataset", None, None],
            ["Last updated", "2026-11-12", None],
            ["Product name", "Active substance", "Route", "Country", "Marketing authorisation holder"],
            ["Example CAR-T therapy", "Engineered T cells", "Intravenous use", "Germany", "Example Bio"],
            ["Ordinary medicine", "Small molecule", "Oral use", "France", "Example Pharma"],
        ])
        items, scanned, matched = parse_workbook(content)
        self.assertEqual(scanned, 2)
        self.assertEqual(matched, 1)
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["title_en"], "Example CAR-T therapy")
        self.assertEqual(items[0]["company"], "Example Bio")
        self.assertIn("not independent confirmation", items[0]["summary_en"])
        self.assertTrue(items[0]["original_url"].startswith(DATA_URL + "#pcell-sheet-1-row-4"))
        self.assertTrue(items[0]["external_id"].startswith("EMA57:"))

    def test_active_substance_column_is_optional(self):
        content = workbook_bytes([
            ["Product name", "Route"],
            ["Gene therapy product", "Intravenous"],
        ])
        items, scanned, matched = parse_workbook(content)
        self.assertEqual((scanned, matched, len(items)), (1, 1, 1))
        self.assertIn("Active substance: not specified", items[0]["summary_en"])

    def test_non_candidate_workbook_returns_no_records(self):
        content = workbook_bytes([
            ["Product name", "Active substance"],
            ["Common analgesic", "Paracetamol"],
        ])
        items, scanned, matched = parse_workbook(content)
        self.assertEqual((items, scanned, matched), ([], 1, 0))

    def test_rejects_non_xlsx_payload(self):
        with self.assertRaises(ValueError):
            parse_workbook(b"not an xlsx file")


if __name__ == "__main__":
    unittest.main()
