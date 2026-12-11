"""Static inventory of SQL DDL embedded in collector Python sources.

This is a conservative review aid, not a SQL parser or proof that dynamic SQL is safe.
"""
import ast
import re
from pathlib import Path

DDL = re.compile(
    r"^\s*(?:CREATE|ALTER|DROP|TRUNCATE|COMMENT\s+ON|GRANT|REVOKE)\b",
    re.IGNORECASE,
)
DO_BLOCK = re.compile(r"^\s*DO\b", re.IGNORECASE)
DDL_VERB = re.compile(r"\b(?:CREATE|ALTER|DROP|TRUNCATE|COMMENT\s+ON|GRANT|REVOKE)\b", re.IGNORECASE)
EXEC_METHODS = {"execute", "executemany"}
ALLOWED_DDL_PATHS = {"collectors/migrations.py", "collectors/init_db.py"}
DEFAULT_ROOT = Path(__file__).resolve().parent


def _string_value(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return node.value
    if isinstance(node, ast.JoinedStr):
        parts = []
        for value in node.values:
            if isinstance(value, ast.Constant) and isinstance(value.value, str):
                parts.append(value.value)
            else:
                parts.append(" ")
        return "".join(parts)
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Add):
        left, right = _string_value(node.left), _string_value(node.right)
        if left is not None and right is not None:
            return left + right
    return None


def _literal_strings(node):
    value = _string_value(node)
    if value is not None:
        return [value]
    if isinstance(node, (ast.List, ast.Tuple, ast.Set)):
        return [item for child in node.elts if (item := _string_value(child)) is not None]
    return []


def _is_schema_ddl(sql):
    if DDL.match(sql):
        return True
    # A DO block is suspicious only when its body contains a schema-changing verb.
    return bool(DO_BLOCK.match(sql) and DDL_VERB.search(sql[sql.find("$") + 2:] if "$" in sql else sql))


def scan_source(source, path="<memory>"):
    """Return literal DDL execution sites, including simple list-driven SQL loops."""
    tree = ast.parse(source, filename=str(path))
    functions = [
        node for node in ast.walk(tree)
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
    ]
    assigned = {}
    loop_sql = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.Assign):
            values = _literal_strings(node.value)
            if values:
                for target in node.targets:
                    if isinstance(target, ast.Name):
                        assigned[target.id] = values
        elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
            values = _literal_strings(node.value) if node.value else []
            if values:
                assigned[node.target.id] = values
        elif isinstance(node, ast.For) and isinstance(node.target, ast.Name):
            if isinstance(node.iter, ast.Name):
                loop_sql[node.target.id] = assigned.get(node.iter.id, [])

    findings = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        func = node.func
        if not isinstance(func, ast.Attribute) or func.attr not in EXEC_METHODS:
            continue
        if not node.args:
            continue
        arg = node.args[0]
        sql_values = _literal_strings(arg)
        if isinstance(arg, ast.Name):
            sql_values = assigned.get(arg.id, loop_sql.get(arg.id, []))
        for sql in sql_values:
            if not _is_schema_ddl(sql):
                continue
            enclosing = [
                fn for fn in functions
                if fn.lineno <= node.lineno <= fn.end_lineno
            ]
            function = min(
                enclosing, key=lambda fn: fn.end_lineno - fn.lineno
            ).name if enclosing else "<module>"
            findings.append({
                "path": str(path),
                "line": node.lineno,
                "function": function,
                "statement": re.sub(r"\s+", " ", sql).strip()[:100],
            })
    return sorted(findings, key=lambda item: (item["path"], item["line"]))


def classify_findings(findings):
    """Separate explicitly designated bootstrap/migration DDL from runtime findings."""
    allowed, violations = [], []
    for finding in findings:
        target = allowed if finding["path"] in ALLOWED_DDL_PATHS else violations
        target.append(finding)
    return {"allowed": allowed, "violations": violations}


def scan_collectors(root=DEFAULT_ROOT):
    """Scan Python source files beneath collectors/."""
    root = Path(root)
    findings = []
    for path in sorted(root.rglob("*.py")):
        if any(part in {".git", "__pycache__"} for part in path.parts):
            continue
        findings.extend(
            scan_source(path.read_text(encoding="utf-8"), path.relative_to(root.parent))
        )
    return findings


if __name__ == "__main__":
    report = classify_findings(scan_collectors())
    for label in ("allowed", "violations"):
        for finding in report[label]:
            print("{path}:{line} {function}: {statement}".format(**finding))
    raise SystemExit(1 if report["violations"] else 0)
