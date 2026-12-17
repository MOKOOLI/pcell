import tempfile
import unittest
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from migrations import _apply_repository_sql_migrations


class FakeCursor:
    def __init__(self):
        self.applied = {}
        self.executed_sql = []
        self._fetch = None

    def execute(self, statement, params=None):
        normalized = statement.strip().lower()
        if normalized.startswith("select checksum_sha256"):
            self._fetch = (self.applied[params[0]],) if params[0] in self.applied else None
        elif normalized.startswith("insert into pcell_schema_migrations"):
            self.applied[params[0]] = params[1]
        elif normalized.startswith("create table if not exists pcell_schema_migrations"):
            return
        else:
            self.executed_sql.append(statement)

    def fetchone(self):
        return self._fetch


class RepositorySqlMigrationsTests(unittest.TestCase):
    def test_applies_in_filename_order_and_skips_applied_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "20261217_02_second.sql").write_text("SELECT 2;", encoding="utf-8")
            (root / "20261217_01_first.sql").write_text("SELECT 1;", encoding="utf-8")
            cursor = FakeCursor()

            _apply_repository_sql_migrations(cursor, root)
            self.assertEqual(cursor.executed_sql, ["SELECT 1;", "SELECT 2;"])
            self.assertEqual(list(cursor.applied), ["20261217_01_first.sql", "20261217_02_second.sql"])

            _apply_repository_sql_migrations(cursor, root)
            self.assertEqual(cursor.executed_sql, ["SELECT 1;", "SELECT 2;"])

    def test_rejects_modified_already_applied_migration(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            migration = root / "20261217_01_first.sql"
            migration.write_text("SELECT 1;", encoding="utf-8")
            cursor = FakeCursor()
            _apply_repository_sql_migrations(cursor, root)
            migration.write_text("SELECT 2;", encoding="utf-8")

            with self.assertRaisesRegex(RuntimeError, "Add a new migration"):
                _apply_repository_sql_migrations(cursor, root)


if __name__ == "__main__":
    unittest.main()
