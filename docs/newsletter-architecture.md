# PCELL Newsletter — privacy-first implementation plan

## Release boundary

This commit adds only the database schema. It does not collect addresses, send email, activate subscriptions, or enable newsletter campaigns. No production database migration has been run.

## Lifecycle

1. A visitor explicitly opts in, accepts a versioned consent statement, and may choose optional modality interests.
2. The server normalizes the email and creates or refreshes a `pending` record. Pending addresses are never eligible for campaigns.
3. A cryptographically random confirmation token is emailed. Only its SHA-256 hash is stored; the raw token exists only in the confirmation URL/email. Confirmation expires after 24 hours.
4. Confirmation changes the record to `active`, clears the confirmation hash and expiry, and records `confirmed_at`.
5. Every campaign includes an opaque unsubscribe token. Unsubscribe changes status to `unsubscribed` immediately; no further campaign is sent.
6. Expired pending records are eligible for scheduled deletion. Unsubscribed suppression records should be retained in minimal form to prevent accidental re-subscription without fresh consent.

## Data minimization

- Store normalized email, consent version/time, optional interests, status, and opaque token hashes only.
- Do not store raw IP addresses, user-agent fingerprints, or raw confirmation/unsubscribe tokens.
- Never expose subscriber rows or addresses to sponsors. Sponsor reporting is aggregate-only and should suppress small cohorts.
- Interests are optional and must not be used to infer sensitive traits.
- Provide a privacy notice, retention schedule, and a data deletion contact before launch.

## Email delivery gate

The application must fail closed until a transactional email provider is configured. The initial adapter may support Resend via server-only `RESEND_API_KEY` and verified `NEWSLETTER_FROM_EMAIL`. Never put provider credentials in client code. Do not use personal Gmail for bulk campaigns. Do not send a campaign automatically when a record is approved; campaign dispatch remains an explicit editorial action.

Required deployment configuration before activation:
- `RESEND_API_KEY`
- `NEWSLETTER_FROM_EMAIL` (verified sender/domain)
- `NEXT_PUBLIC_SITE_URL` (canonical HTTPS origin)
- `NEWSLETTER_TOKEN_SECRET` (high-entropy server-only secret for token/rate-limit derivation)

## Abuse controls required before public launch

- DB-backed rate limits for both normalized email and a keyed hash of client IP; never trust forwarded IP headers unless the hosting platform's trusted-proxy behavior is documented.
- Generic response text to avoid account/subscription enumeration.
- Strict input validation, same-origin/CSRF protections where applicable, and no open redirects.
- Constant-time token-hash comparison where practical; single-use confirmation tokens.
- Unsubscribe endpoint must be idempotent and support RFC 8058 one-click POST once campaign delivery is implemented.
- Audit consent text version and timestamp; do not pre-check consent.

## Schema

`newsletter_subscribers` is introduced in `collectors/migrations.py` and `db/schema.sql`. This migration is additive and idempotent. It must first be run against the dedicated Preview database, never Production without explicit approval.
