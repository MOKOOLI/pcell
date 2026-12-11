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
EXEC_METHODS = {"execute", "executemany"}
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


def scan_source(source, path="<memory>"):
    """Return literal DDL execution sites from one Python source string."""
    tree = ast.parse(source, filename=str(path))
    functions = [
        node for node in ast.walk(tree)
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
    ]
    findings = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        func = node.func
        if not isinstance(func, ast.Attribute) or func.attr not in EXEC_METHODS:
            continue
        if not node.args:
            continue
        sql = _string_value(node.args[0])
        if sql is None or not DDL.match(sql):
            continue
        enclosing = [
            fn for fn in functions
            if fn.lineno <= node.lineno <= fn.end_lineno
        ]
        function = min(enclosing, key=lambda fn: fn.end_lineno - fn.lineno).name if enclosing else "<module>"
        findings.append({
            "path": str(path),
            "line": node.lineno,
            "function": function,
            "statement": re.sub(r"\s+", " ", sql).strip()[:100],
        })
    return sorted(findings, key=lambda item: (item["path"], item["line"]))


def scan_collectors(root=DEFAULT_ROOT):
    """Scan Python source files beneath collectors/."""
    root = Path(root)
    findings = []
    for path in sorted(root.rglob("*.py")):
        if any(part in {".git", "__pycache__"} for part in path.parts):
            continue
        findings.extend(scan_source(path.read_text(encoding="utf-8"), path.relative_to(root.parent)))
    return findings


if __name__ == "__main__":
    findings = scan_collectors()
    for finding in findings:
        print("{path}:{line} {function}: {statement}".format(**finding))
    raise SystemExit(1 if findings else 0)
