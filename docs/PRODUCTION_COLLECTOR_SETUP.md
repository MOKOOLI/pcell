# Production collector activation

The Production collector workflow is deliberately disabled by default. It does not run until the repository variable `PCELL_PRODUCTION_COLLECTOR_ENABLED` is set to the exact value `true`.

## Required GitHub Actions environment secrets

Create/use the GitHub Actions environment named `production` and add:

- `PCELL_PRODUCTION_DATABASE_URL`: Neon Production connection string for a restricted runtime role. It must not be an owner, superuser, role with CREATEDB, or role with CREATEROLE. It needs SELECT/INSERT/UPDATE on collector-managed public tables, USAGE/SELECT on public sequences, and DELETE only on `story_evidence_groups` (the evidence-group collector rebuilds this derived table). It must not have general DELETE or DDL privileges.
- `PCELL_PRODUCTION_MIGRATION_DATABASE_URL`: Neon Production connection string for the migration role. It must target the same database as the runtime URL and use a different database role.

Keep the existing repository secret `PCELL_PREVIEW_DATABASE_URL` available: the Production workflow reads it only to verify that the Production endpoint is a different Neon branch; it never writes to Preview. Do not paste connection strings into chat, issues, pull requests, or logs. Do not reuse the Preview connection strings for either Production role. The workflow also compares the Production endpoint with the Preview endpoint and refuses to run if both resolve to the same Neon branch. It checks the database identity and rejects elevated runtime roles before collectors start.

## Enable and run

1. Add the two secrets to the GitHub Actions `production` environment.
2. Add the repository variable `PCELL_PRODUCTION_COLLECTOR_ENABLED=true` only after both secrets are validated.
3. For a manual run, open Actions → Production Collectors → Run workflow and check the explicit Production confirmation.
4. Scheduled runs execute daily at 03:17 UTC. Preview collection remains a separate workflow and uses its own credentials.

The workflow uses the existing collector set and applies idempotent schema migrations with the migration role before switching to the restricted runtime role. It never falls back to Vercel's `DATABASE_URL` or to Preview credentials.

## Health metrics

Each collector run records duration, status, error, records considered by the persistence layer, newly inserted rows, and updated rows. The `records_seen` metric is the count submitted to PCELL's persistence layer; provider-specific runs may additionally record raw API result counts in `provider_runs`.


## Restricted runtime-role grants

Create `pcell_collector_prod` with read-only access first (no admin role membership), then grant the collector-specific privileges using the Production migration/owner role:

```sql
GRANT CONNECT ON DATABASE neondb TO pcell_collector_prod;
GRANT USAGE ON SCHEMA public TO pcell_collector_prod;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO pcell_collector_prod;
GRANT DELETE ON TABLE public.story_evidence_groups TO pcell_collector_prod;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO pcell_collector_prod;
ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE ON TABLES TO pcell_collector_prod;
ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO pcell_collector_prod;
```

The workflow preflight checks the exact tables used for source health, provider health, daily briefings and evidence-group rebuilds, plus sequence usage. It rejects an elevated runtime role and does not grant the collector general delete or schema-creation rights.
