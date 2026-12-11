# Read-only schema promotion preflight

The preflight compares the public PostgreSQL schema on the Preview database
(the source) with the Production database (the target). It checks tables,
column types/nullability, constraints, and index definitions.

## Safety guarantees

- Both connections are opened with PostgreSQL read-only mode enabled.
- The tool verifies `transaction_read_only` before reading schema metadata.
- It only queries PostgreSQL catalogs and `information_schema`.
- It does not count or export application rows.
- It does not execute migrations, DDL, DML, collectors, or data transfers.
- It refuses identical connection URLs and also rejects distinct DSN strings
  that resolve to the same host, port, and database (including differences in
  credentials or connection-parameter ordering).
- Connection strings and parsed credentials are never printed.

The endpoint check is deliberately conservative and is not a cryptographic
proof of Neon branch identity. DNS aliases, proxies, or provider-specific
routing can obscure the final database identity. Independently verify the
Preview and Production secret destinations in the provider console before
running the workflow.

A compatible result means the target contains the schema objects observed on
Preview. It does **not** authorize a migration or data transfer, prove that
the collector secret points to the inspected Preview branch, or validate
application-level data compatibility.

## GitHub Actions manual run

The manual `Schema Preflight (Read-only)` workflow also requires the repository
variable `PCELL_PREVIEW_DB_ISOLATED` to be set to the exact string `true`.
Set this variable only after independently confirming that
`PCELL_PREVIEW_DATABASE_URL` points to an isolated Neon Preview branch, not
Production. The workflow also requires the `PCELL_PRODUCTION_DATABASE_URL`
secret. The variable is an explicit operator confirmation gate; it does not
inspect or prove the identity of the database behind either secret.

## Run locally

Install the collector dependencies:

```bash
python -m pip install -r collectors/requirements.txt
```

Set the two connection variables in your shell or secret manager. Do not
commit them to the repository or paste them into issue comments:

- `PCELL_PREVIEW_DATABASE_URL`
- `PCELL_PRODUCTION_DATABASE_URL`

Then run:

```bash
python collectors/schema_preflight.py
```

Exit codes:

- `0`: no source schema differences were found.
- `1`: differences were found; promotion must remain blocked.
- `2`: configuration or inspection error; promotion must remain blocked.

Review the JSON report before planning any migration. This utility is a
preflight only; it intentionally has no apply, repair, or transfer mode.
