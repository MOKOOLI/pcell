# PCELL API Standards

## Contract-first policy

Every HTTP API exposed by PCELL must have an OpenAPI 3.1 contract in the repository. The contract is the reviewable source of truth for request parameters, response bodies, status codes, authentication requirements, rate limits, and error formats.

## Required rules

1. Add or update the OpenAPI operation in `openapi.yaml` in the same pull request as the route change.
2. Use stable `operationId` values and explicit request/response schemas.
3. Document success and expected error responses, including validation and dependency failures.
4. Keep source provenance and confidence semantics explicit. Do not present discovery leads as verified facts.
5. Avoid exposing internal database fields or secrets in public responses.
6. Treat breaking changes as a new API version. The current `/api/*` routes remain compatibility endpoints; new externally committed contracts should use `/api/v1/*` after the versioned router is introduced.
7. Validate the contract in CI with Spectral. Do not merge a contract change while lint fails.
8. Add automated route/contract conformance tests for each endpoint before enabling public developer access.

## Documentation and SDK release gates

- Swagger UI or Redoc must render from the checked-in OpenAPI document.
- Authentication, quotas, usage metering, and support policy must be implemented before commercial API access is announced.
- Generate SDKs only after the public v1 schema and error model are stable.
- Never claim an endpoint is publicly supported merely because it exists internally.

## Current route coverage

All 9 existing Next.js API route files are represented in `openapi.yaml`:

| Route | Methods | Access classification |
|---|---|---|
| `/api/trials` | GET | Read-only intelligence |
| `/api/atlas` | GET | Read-only intelligence |
| `/api/atlas/events` | GET | Read-only monitoring |
| `/api/editorial` | GET, PATCH | Internal; HTTP Basic auth via middleware |
| `/api/entity-aliases` | GET, PATCH | Internal; HTTP Basic auth via middleware |
| `/api/newsletter/campaigns` | GET, POST, PATCH | Internal; HTTP Basic auth via middleware |
| `/api/newsletter/subscribe` | POST | Public double opt-in |
| `/api/newsletter/confirm` | GET, POST | Public token-based confirmation |
| `/api/newsletter/unsubscribe` | POST | Public token-based unsubscribe |

The route inventory is based on the `app/api/**/route.ts` tree at the time of this audit. Re-run the inventory whenever routes are added or removed.

## Security notes

- The editorial, entity-alias, and newsletter-campaign paths are protected by Next.js middleware using configured PCELL editorial credentials. The middleware overwrites the internal actor/role headers after authentication.
- Configure `PCELL_EDITORIAL_USERS` (preferred) or the legacy `PCELL_EDITORIAL_USER` and `PCELL_EDITORIAL_PASSWORD` variables before using internal workspaces.
- Public newsletter endpoints use double opt-in and opaque tokens; never log or publish raw tokens.
- Same-origin checks are defense-in-depth, not a substitute for authentication.
- The current routes are not yet a supported public developer API. Public v1 needs an explicit auth model, rate limits, stable error envelope, conformance tests, and versioned routing.
