import unittest

from collectors.ddl_scan import scan_source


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
        findings = scan_source(source)
        self.assertEqual(len(findings), 2)

    def test_detects_ddl_prefix_in_f_string(self):
        source = '''
def migrate(table):
    cur.execute(f"CREATE TABLE {table} (id INTEGER)")
'''
        findings = scan_source(source)
        self.assertEqual(len(findings), 1)
        self.assertIn("CREATE TABLE", findings[0]["statement"])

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


if __name__ == "__main__":
    unittest.main()
