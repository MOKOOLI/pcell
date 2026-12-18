# Automated CORDIS and FundingData ingestion

PCELL collects these providers through the scheduled collector pipeline. Email notifications from CORDIS are informational; they are not an import step.

## CORDIS

- Production workflow: `.github/workflows/collect-production.yml` (daily, 03:17 UTC).
- Collector: `collectors/cordis.py`.
- Authentication: GitHub Actions environment secret `CORDIS_API_KEY`.
- The collector submits a bounded CORDIS Data Extraction API task, polls its status, downloads the signed result URL, parses JSON/ZIP exports, filters for direct cell/gene-therapy evidence, and upserts records into `news_items`.
- Do not store signed extraction URLs in source control. The collector redacts the API key and signed URLs from logs.
- CORDIS limits extraction concurrency and retention. If the provider quota is full, the collector defers instead of repeatedly submitting jobs. If the provider rejects a request, logs must retain a short redacted diagnostic.

## FundingData

- Production workflow: same daily Production collector pipeline.
- Collector: `collectors/funding_radar.py`.
- Authentication: GitHub Actions environment secret `FUNDINGDATA_API_KEY`.
- The collector runs automatically on Mondays (UTC) as part of the daily pipeline. This weekly cadence is intentional for the Free plan: 31 bounded requests and at most 155 raw rows per run, leaving headroom under the documented 100 requests/day and 1,000 records/month limits.
- FundingData rows are admitted only when a modality-level CGT signal and a cited publisher URL are present. Saved items are tagged for the industry/investment radar and linked to their original cited source.

## Production safety and verification

- Production writes are gated by `PCELL_PRODUCTION_COLLECTOR_ENABLED=true` and the dedicated `production` GitHub Actions environment.
- Production and Preview database URLs are checked for branch isolation before migrations or collection.
- A provider is not considered operational merely because its API key exists. Verify the collector run outcome, raw rows, inserted/updated counts, and the resulting records in the Production UI.
- If CORDIS returns HTTP 200 with `status=false`, the collector records the provider's short redacted error detail rather than reporting an unhelpful generic HTTP 200 failure.
