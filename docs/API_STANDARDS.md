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

## Current coverage

- `GET /api/trials`: documented in `openapi.yaml`.
- Other routes: add each to the contract as they are audited; undocumented routes are not considered public API.
