"""Read-only schema compatibility preflight for Preview -> Production promotion.

This module never performs DDL or DML. Both connections are opened in
read-only transactions and only PostgreSQL catalog metadata is queried.
"""
from __future__ import annotations

import json
import os
import sys
from typing import Any

import psycopg2
from psycopg2.extensions import parse_dsn


TABLES_SQL = """
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name
"""

COLUMNS_SQL = """
SELECT table_name, column_name, data_type, udt_name, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position
"""

CONSTRAINTS_SQL = """
SELECT c.relname AS table_name, con.conname AS constraint_name,
       con.contype AS constraint_type, pg_get_constraintdef(con.oid, true) AS definition
FROM pg_constraint con
JOIN pg_class c ON c.oid = con.conrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
ORDER BY c.relname, con.conname
"""

INDEXES_SQL = """
SELECT tablename AS table_name, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname
"""


def _rows(cursor, sql: str) -> list[tuple]:
    cursor.execute(sql)
    return cursor.fetchall()


def read_schema(connection) -> dict[str, Any]:
    """Read public-schema metadata from an already read-only connection."""
    with connection.cursor() as cursor:
        cursor.execute("SHOW transaction_read_only")
        if str(cursor.fetchone()[0]).lower() not in {"on", "true", "1"}:
            raise RuntimeError("Refusing schema inspection: transaction is not read-only")

        tables = {row[0] for row in _rows(cursor, TABLES_SQL)}
        columns: dict[str, dict[str, tuple[str, str, str]]] = {}
        for table, column, data_type, udt_name, nullable in _rows(cursor, COLUMNS_SQL):
            columns.setdefault(table, {})[column] = (data_type, udt_name, nullable)

        constraints: dict[str, dict[str, tuple[str, str]]] = {}
        for table, name, kind, definition in _rows(cursor, CONSTRAINTS_SQL):
            constraints.setdefault(table, {})[name] = (kind, definition)

        indexes: dict[str, dict[str, str]] = {}
        for table, name, definition in _rows(cursor, INDEXES_SQL):
            indexes.setdefault(table, {})[name] = definition

    return {
        "tables": tables,
        "columns": columns,
        "constraints": constraints,
        "indexes": indexes,
    }


def _endpoint_identity(dsn: str) -> tuple[str, str, str] | None:
    """Return a conservative host/port/database identity without exposing secrets."""
    try:
        params = parse_dsn(dsn)
    except (TypeError, ValueError, psycopg2.Error):
        return None

    host = params.get("host", "localhost")
    port = params.get("port", "5432")
    database = params.get("dbname") or params.get("user")
    if not host or not database:
        return None

    # libpq accepts comma-separated host/port lists. Normalize ordering so
    # equivalent DSNs with reordered parameters or host lists are rejected.
    hosts = ",".join(sorted(part.strip().lower() for part in host.split(",")))
    ports = ",".join(sorted(part.strip() for part in port.split(",")))
    return hosts, ports, database


def compare_schemas(source: dict[str, Any], target: dict[str, Any]) -> dict[str, Any]:
    """Report source objects absent or structurally different in the target."""
    source_tables = set(source["tables"])
    target_tables = set(target["tables"])
    missing_tables = sorted(source_tables - target_tables)

    missing_columns = []
    incompatible_columns = []
    missing_constraints = []
    changed_constraints = []
    missing_indexes = []
    changed_indexes = []

    for table in sorted(source_tables & target_tables):
        src_cols = source["columns"].get(table, {})
        dst_cols = target["columns"].get(table, {})
        for name, signature in sorted(src_cols.items()):
            if name not in dst_cols:
                missing_columns.append({"table": table, "column": name})
            elif tuple(dst_cols[name]) != tuple(signature):
                incompatible_columns.append({
                    "table": table,
                    "column": name,
                    "source": list(signature),
                    "target": list(dst_cols[name]),
                })

        for name, signature in sorted(source["constraints"].get(table, {}).items()):
            target_signature = target["constraints"].get(table, {}).get(name)
            if target_signature is None:
                missing_constraints.append({"table": table, "name": name})
            elif tuple(target_signature) != tuple(signature):
                changed_constraints.append({"table": table, "name": name})

        for name, definition in sorted(source["indexes"].get(table, {}).items()):
            target_definition = target["indexes"].get(table, {}).get(name)
            if target_definition is None:
                missing_indexes.append({"table": table, "name": name})
            elif target_definition != definition:
                changed_indexes.append({"table": table, "name": name})

    report = {
        "source_only_tables": missing_tables,
        "missing_columns": missing_columns,
        "incompatible_columns": incompatible_columns,
        "missing_constraints": missing_constraints,
        "changed_constraints": changed_constraints,
        "missing_indexes": missing_indexes,
        "changed_indexes": changed_indexes,
    }
    report["compatible"] = not any(report.values())
    return report


def _connect_read_only(dsn: str, label: str):
    connection = psycopg2.connect(
        dsn,
        connect_timeout=10,
        application_name=f"pcell-schema-preflight-{label}",
        options="-c default_transaction_read_only=on",
    )
    connection.set_session(readonly=True, autocommit=False)
    return connection


def run_preflight(preview_dsn: str, production_dsn: str) -> dict[str, Any]:
    """Compare Preview against Production without modifying either database."""
    if not preview_dsn or not production_dsn:
        raise ValueError("Both Preview and Production database URLs are required")
    if preview_dsn == production_dsn:
        raise ValueError("Preview and Production URLs are identical; refusing to continue")

    preview_identity = _endpoint_identity(preview_dsn)
    production_identity = _endpoint_identity(production_dsn)
    if preview_identity is not None and preview_identity == production_identity:
        raise ValueError(
            "Preview and Production resolve to the same host, port, and database; "
            "refusing to continue"
        )

    preview = _connect_read_only(preview_dsn, "preview")
    production = None
    try:
        production = _connect_read_only(production_dsn, "production")
        preview_schema = read_schema(preview)
        production_schema = read_schema(production)
        return {
            "mode": "read-only",
            "source": "Preview",
            "target": "Production",
            "preview_table_count": len(preview_schema["tables"]),
            "production_table_count": len(production_schema["tables"]),
            "report": compare_schemas(preview_schema, production_schema),
        }
    finally:
        preview.rollback()
        preview.close()
        if production is not None:
            production.rollback()
            production.close()


def main() -> int:
    preview_dsn = os.environ.get("PCELL_PREVIEW_DATABASE_URL", "")
    production_dsn = os.environ.get("PCELL_PRODUCTION_DATABASE_URL", "")
    try:
        result = run_preflight(preview_dsn, production_dsn)
    except Exception as exc:  # Fail closed; never print connection strings.
        print(json.dumps({"mode": "read-only", "error": str(exc)}, indent=2))
        return 2

    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["report"]["compatible"] else 1


if __name__ == "__main__":
    sys.exit(main())
