import unittest

from collectors.schema_preflight import compare_schemas, run_preflight


def snapshot(
    tables=("news_items",),
    columns=None,
    constraints=None,
    indexes=None,
):
    return {
        "tables": set(tables),
        "columns": columns or {},
        "constraints": constraints or {},
        "indexes": indexes or {},
    }


class SchemaPreflightTests(unittest.TestCase):
    def test_identical_schemas_are_compatible(self):
        schema = snapshot(
            columns={"news_items": {"id": ("integer", "int4", "NO")}},
            constraints={"news_items": {"news_items_pkey": ("p", "PRIMARY KEY (id)")}},
            indexes={"news_items": {"news_items_pkey": "CREATE UNIQUE INDEX news_items_pkey"}},
        )
        report = compare_schemas(schema, schema)
        self.assertTrue(report["compatible"])
        self.assertEqual(report["source_only_tables"], [])

    def test_reports_missing_tables_columns_constraints_and_indexes(self):
        source = snapshot(
            tables=("news_items", "trial_snapshots"),
            columns={"news_items": {"id": ("integer", "int4", "NO"), "external_id": ("text", "text", "YES")}},
            constraints={"news_items": {"news_items_pkey": ("p", "PRIMARY KEY (id)")}},
            indexes={"news_items": {"idx_news_external_id": "CREATE INDEX idx_news_external_id"}},
        )
        target = snapshot(
            columns={"news_items": {"id": ("integer", "int4", "NO")}},
        )
        report = compare_schemas(source, target)
        self.assertEqual(report["source_only_tables"], ["trial_snapshots"])
        self.assertEqual(report["missing_columns"], [{"table": "news_items", "column": "external_id"}])
        self.assertEqual(report["missing_constraints"], [{"table": "news_items", "name": "news_items_pkey"}])
        self.assertEqual(report["missing_indexes"], [{"table": "news_items", "name": "idx_news_external_id"}])
        self.assertFalse(report["compatible"])

    def test_reports_incompatible_column_signature(self):
        source = snapshot(columns={"news_items": {"id": ("bigint", "int8", "NO")}})
        target = snapshot(columns={"news_items": {"id": ("integer", "int4", "NO")}})
        report = compare_schemas(source, target)
        self.assertEqual(len(report["incompatible_columns"]), 1)
        self.assertFalse(report["compatible"])

    def test_reports_changed_constraint_and_index_definitions(self):
        source = snapshot(
            constraints={"news_items": {"source_type_check": ("c", "CHECK (source_type IN ('patent'))")}},
            indexes={"news_items": {"idx_news": "CREATE INDEX idx_news ON news_items (published_at)"}},
        )
        target = snapshot(
            constraints={"news_items": {"source_type_check": ("c", "CHECK (source_type IN ('journal'))")}},
            indexes={"news_items": {"idx_news": "CREATE INDEX idx_news ON news_items (fetched_at)"}},
        )
        report = compare_schemas(source, target)
        self.assertEqual(report["changed_constraints"], [{"table": "news_items", "name": "source_type_check"}])
        self.assertEqual(report["changed_indexes"], [{"table": "news_items", "name": "idx_news"}])
        self.assertFalse(report["compatible"])

    def test_refuses_identical_connection_urls_before_connecting(self):
        with self.assertRaisesRegex(ValueError, "identical"):
            run_preflight("postgres://same", "postgres://same")

    def test_refuses_different_urls_for_same_endpoint_before_connecting(self):
        preview = "postgresql://alice:preview-secret@db.example:5432/pcell?sslmode=require"
        production = "postgresql://bob:production-secret@db.example:5432/pcell?application_name=prod&sslmode=require"
        with self.assertRaisesRegex(ValueError, "same host, port, and database"):
            run_preflight(preview, production)

    def test_refuses_same_endpoint_when_dsn_parameter_order_differs(self):
        from collectors.schema_preflight import _endpoint_identity

        first = "postgresql://user:secret@db.example:5432/pcell?sslmode=require&connect_timeout=10"
        second = "postgresql://user:secret@db.example:5432/pcell?connect_timeout=10&sslmode=require"
        self.assertEqual(_endpoint_identity(first), _endpoint_identity(second))

    def test_refuses_missing_connection_urls_before_connecting(self):
        with self.assertRaisesRegex(ValueError, "required"):
            run_preflight("", "postgres://production")


class FakeCursor:
    def __init__(self, read_only):
        self.read_only = read_only
        self.queries = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, query):
        self.queries.append(query)

    def fetchone(self):
        return (self.read_only,)

    def fetchall(self):
        return []


class FakeConnection:
    def __init__(self, read_only):
        self.fake_cursor = FakeCursor(read_only)

    def cursor(self):
        return self.fake_cursor


class ReadOnlyConnectionGuardTests(unittest.TestCase):
    def test_refuses_connection_not_in_read_only_mode_before_catalog_queries(self):
        from collectors.schema_preflight import read_schema

        connection = FakeConnection("off")
        with self.assertRaisesRegex(RuntimeError, "not read-only"):
            read_schema(connection)
        self.assertEqual(connection.fake_cursor.queries, ["SHOW transaction_read_only"])

    def test_reads_catalogs_only_after_read_only_mode_is_confirmed(self):
        from collectors.schema_preflight import read_schema

        connection = FakeConnection("on")
        schema = read_schema(connection)
        self.assertEqual(schema["tables"], set())
        self.assertEqual(
            connection.fake_cursor.queries[0],
            "SHOW transaction_read_only",
        )
        self.assertEqual(len(connection.fake_cursor.queries), 5)


if __name__ == "__main__":
    unittest.main()
