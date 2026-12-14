# PCELL Developer API

## Release scope

The first release is read-only and serves records already indexed in `news_items`. It does not expose database writes, raw upstream credentials, or third-party source payloads beyond fields stored by PCELL.

## Resources

- `GET /api/v1/companies` — company activity aggregates.
- `GET /api/v1/clinical-trials` — clinical-trial records.
- `GET /api/v1/patents` — patent records.
- `GET /api/v1/funding` — records tagged `event-type:financing`.
- `GET /api/v1/events` — records tagged `event:official-event-calendar`.
- `GET /api/v1/news` — news records.
- `GET /api/v1/therapies` — records with technology tags.

All endpoints accept `q`, `limit` (1–100), and `offset`. Clinical and general record endpoints also accept `phase` and `company`. Responses include pagination and provenance fields when present.

## Deployment checklist

1. Review and apply `db/migrations/20261214_developer_api.sql` to the intended Neon branch. Do not apply it to Production until the owner approves the target.
2. Configure `PCELL_API_ADMIN_TOKEN` as a Vercel environment secret for the intended deployment environment. Use a high-entropy random value; never commit it.
3. Ensure `DATABASE_URL` points to the database where the migration was applied.
4. Deploy the branch and verify `GET /api/v1/openapi`.
5. Provision a key through the protected admin endpoint. The raw key is returned once and cannot be recovered.

## Provision a key

```bash
curl -X POST "https://pcell-app.vercel.app/api/admin/api-keys" \
  -H "Authorization: Bearer $PCELL_API_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Research integration","plan":"developer","scopes":["clinical-trials","patents"]}'
```

The `developer` plan is limited to 1,000 requests/day; the `professional` plan is limited to 10,000 requests/day. Professional keys are provisioned only after review. These are technical quotas, not paid subscriptions; billing is not implemented.

## Revoke a key

Use the `key_prefix` returned at creation:

```bash
curl -X DELETE "https://pcell-app.vercel.app/api/admin/api-keys?prefix=pcell_XXXXXXX" \
  -H "Authorization: Bearer $PCELL_API_ADMIN_TOKEN"
```

## Important

- Keys are SHA-256 hashed at rest; the raw secret is shown only once.
- Daily quota counters are incremented atomically in PostgreSQL.
- API usage audit stores the key prefix, endpoint, status and timestamp—not the bearer secret.
- The API is read-only. Source URLs and confidence metadata are returned when available.
- Review upstream provider terms before commercial redistribution. PCELL does not grant rights to third-party source content.
- A public docs page or OpenAPI spec does not mean the migration, environment secret, key provisioning or billing is already active.
