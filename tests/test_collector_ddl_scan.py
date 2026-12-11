import unittest

from collectors.ddl_scan import classify_findings, scan_source


class CollectorDdlScannerTests(unittest.TestCase):
    def test_detects_multiline_create_inside_function(self):
        source = '''
def run():
    cur.execute("""
        CREATE TABLE IF NOT EXISTS sample (
            id BIGSERIAL PRIMARY KEY
        )
    """)
'''
        findings = scan_source(source, "collectors/example.py")
        self.assertEqual(len(findings), 1)
        self.assertEqual(findings[0]["function"], "run")
        self.assertTrue(findings[0]["statement"].startswith("CREATE TABLE"))

    def test_detects_alter_and_drop_statements(self):
        source = '''
cur.execute("ALTER TABLE sample ADD COLUMN note TEXT")
cur.execute("DROP TABLE IF EXISTS old_sample")
'''
        self.assertEqual(len(scan_source(source)), 2)

    def test_detects_ddl_prefix_in_f_string(self):
        source = '''
def migrate(table):
    cur.execute(f"CREATE TABLE {table} (id INTEGER)")
'''
        findings = scan_source(source)
        self.assertEqual(len(findings), 1)
        self.assertIn("CREATE TABLE", findings[0]["statement"])

    def test_detects_list_driven_migration_statements(self):
        source = '''
def migrate():
    statements = [
        "ALTER TABLE sample ADD COLUMN note TEXT",
        "CREATE INDEX idx_sample ON sample (id)",
    ]
    for statement in statements:
        cur.execute(statement)
'''
        findings = scan_source(source, "collectors/migrations.py")
        self.assertEqual(len(findings), 2)
        self.assertTrue(all(item["function"] == "migrate" for item in findings))

    def test_detects_schema_changes_inside_do_block(self):
        source = '''
cur.execute("""DO $$ BEGIN
    ALTER TABLE sample ADD COLUMN note TEXT;
END $$""")
'''
        findings = scan_source(source)
        self.assertEqual(len(findings), 1)
        self.assertTrue(findings[0]["statement"].startswith("DO $$"))

    def test_ignores_select_and_data_mutation_statements(self):
        source = '''
cur.execute("SELECT * FROM sample")
cur.execute("INSERT INTO sample (id) VALUES (%s)", (1,))
cur.execute("DELETE FROM sample WHERE id=%s", (1,))
'''
        self.assertEqual(scan_source(source), [])

    def test_ignores_ddl_words_in_comments_and_unexecuted_strings(self):
        source = '''
# CREATE TABLE fake (id INTEGER)
sql = "DROP TABLE fake"
cur.execute("SELECT 'ALTER TABLE' AS harmless")
'''
        self.assertEqual(scan_source(source), [])

    def test_classifies_only_explicit_bootstrap_paths_as_allowed(self):
        findings = [
            {"path": "collectors/migrations.py", "line": 1, "function": "run", "statement": "ALTER TABLE"},
            {"path": "collectors/source_registry.py", "line": 2, "function": "run", "statement": "CREATE TABLE"},
        ]
        report = classify_findings(findings)
        self.assertEqual(len(report["allowed"]), 1)
        self.assertEqual(len(report["violations"]), 1)
        self.assertEqual(report["violations"][0]["path"], "collectors/source_registry.py")


if __name__ == "__main__":
    unittest.main()
