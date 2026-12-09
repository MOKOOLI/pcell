# PCELL Newsletter — privacy-first implementation

## Current implementation boundary

The feature code now includes the bilingual signup page, opt-in form, API registration endpoint, Resend transactional confirmation adapter, explicit confirmation page/action, unsubscribe confirmation page/action, database schema and database-backed rate limits. This is branch code only. It has not been deployed, the database migration has not been run, and no real email has been sent. The service fails closed until all required environment variables and a verified sender are configured. The protected Editorial Newsletter Studio also supports campaign drafts, audience-size estimates using aggregate counts only, and an editorial-approved state; it has no campaign dispatch endpoint or bulk-send action.

## Lifecycle

1. A visitor enters an email, explicitly accepts the versioned consent statement, and may choose optional modality interests.
2. The server normalizes the email and creates or refreshes a `pending` record. Pending addresses are never eligible for campaigns.
3. A cryptographically random confirmation token is emailed. Only its SHA-256 hash is stored; the raw token is present only in the confirmation URL. The token expires after 24 hours.
4. Opening the email link only displays a confirmation page. A deliberate user POST is required to activate the record; this avoids automatic subscription by email link scanners. Activation clears the confirmation hash and expiry and records `confirmed_at`.
5. An opaque unsubscribe token is included in the confirmation email. The user sees an unsubscribe page and must explicitly submit the POST action. The status changes to `unsubscribed`.
6. Expired pending records are eligible for scheduled deletion. Unsubscribed suppression records should be retained in minimal form to prevent accidental re-subscription without fresh consent.

## Data minimization

- Store email for delivery, normalized email for uniqueness, consent version/time, optional interests, status, and token hashes.
- Do not store raw IP addresses, user-agent fingerprints, or raw confirmation/unsubscribe tokens.
- Never expose subscriber rows or addresses to sponsors. Sponsor reporting is aggregate-only and should suppress small cohorts.
- Interests are optional and limited to cell-therapy topics; they are not used to infer sensitive traits.
- Provide a full privacy notice, retention schedule, and data deletion contact before launch.

## Editorial identity

- Preferred configuration: `PCELL_EDITORIAL_USERS` as a JSON array of `{ "username", "password", "role" }` objects. Each password must be at least 16 characters. Store this value only as a server-side deployment secret; never commit it.
- Each successful Basic Auth request has its authenticated username injected by middleware as a request header after the incoming header is overwritten. Editorial review and campaign lifecycle events record that username rather than a shared literal.
- Backward-compatible fallback: `PCELL_EDITORIAL_USER` and `PCELL_EDITORIAL_PASSWORD` still work as a single admin account. This fallback does not provide individual attribution.
- Role enforcement: middleware overwrites the client-supplied role header with the authenticated account's configured role. Editors may create and edit campaign drafts; only `admin` may approve a campaign. Editorial story review remains available to both roles. The legacy single-account fallback is mapped to `admin`.
- Basic Auth must be used only over HTTPS and should be replaced by individual session-based authentication before broad team use. Role separation does not replace MFA, session revocation, or an account-management workflow.

## Dispatch idempotency foundation

- Implemented as dormant schema only: one dispatch record per campaign (`UNIQUE(campaign_id)`), unique idempotency key, and one delivery ledger row per `(dispatch_id, subscriber_id)`.
- Delivery rows store subscriber IDs, not email addresses. Provider message IDs are unique. A `needs_reconciliation` state exists for ambiguous provider outcomes.
- No dispatch API, provider campaign sender, worker, or bulk-send action exists. The tables do not themselves guarantee exactly-once delivery: a future sender must reconcile ambiguous provider responses and use provider-side idempotency where supported before retrying.

## Email delivery gate

The application fails closed until a transactional email provider is configured. The current adapter uses Resend through server-side `RESEND_API_KEY` and verified `NEWSLETTER_FROM_EMAIL`. Credentials are never exposed to client code. Do not use personal Gmail for bulk campaigns. Campaign dispatch is not implemented and must remain an explicit editorial action.

Required deployment configuration before activation:
- `RESEND_API_KEY`
- `NEWSLETTER_FROM_EMAIL` (verified sender/domain)
- `NEXT_PUBLIC_SITE_URL` (canonical HTTPS origin)
- `NEWSLETTER_TOKEN_SECRET` (high-entropy server-only secret, at least 32 characters)
- `DATABASE_URL` pointing to the dedicated Preview database during validation

## Abuse controls and remaining launch work

- Implemented: same-origin checks, request-size caps, JSON object validation, strict email/interest validation, generic response for duplicate/limited addresses, single-use 24-hour confirmation tokens, explicit confirmation action, and database-backed hourly limits per keyed email plus a global bucket.
- Implemented: confirmation/unsubscribe pages are non-indexable, non-cacheable, and send a no-referrer policy to reduce token exposure.
- Implemented: stale rate-limit bucket cleanup during signup; no raw IP is stored.
- Remaining: add trusted-proxy-aware IP throttling if the hosting environment's IP header contract is verified; add scheduled expiry cleanup for old pending records.
- Implemented: atomic campaign lifecycle audit events for draft creation, edits, and editorial approval. Campaign changes and their audit event are committed in one SQL statement; event metadata excludes email addresses and newsletter body content.
- Individual Basic Auth account support is implemented through `PCELL_EDITORIAL_USERS`; legacy single-account mode remains available. Role-based permissions and session-based authentication are still pending.
- Remaining before bulk campaigns: implement RFC 8058 one-click unsubscribe headers/POST, campaign sending controls, provider-aware idempotency/reconciliation, delivery/bounce handling, suppression enforcement, and immutable/retention-governed audit export.
- Keep newsletter sends human-triggered; editorial approval must never automatically dispatch an email.

## Schema and safety boundary

`newsletter_subscribers`, `newsletter_rate_limits`, and `newsletter_campaigns` are introduced in `collectors/migrations.py` and `db/schema.sql`. The migration is additive and idempotent. Run it first against the dedicated Preview database. Never migrate Production without explicit approval.
