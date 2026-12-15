# PCELL Connect — authentication implementation gate

This decision note records the implementation gate for member accounts. It deliberately does not introduce a custom password/session implementation.

## Product decision

The member experience should support:
1. Email + password, with verified email before enabling messaging or meeting access.
2. Google sign-in as an optional second method.
3. A single internal member identity regardless of sign-in method.

## Why implementation is gated

Repository review found:
- The app currently has no general member authentication/session implementation.
- Existing editorial authentication is a separate Basic Auth mechanism and must not be reused for scientists.
- The production app uses Next.js 15, Neon Postgres and Vercel.
- The scientist profile submission endpoint is a public submission flow, not an authenticated account.

Implementing private chat before member identity exists would expose private messages and member data to unauthorized users. A hand-rolled password/session system would add avoidable risks around password hashing, verification, reset, session rotation, CSRF, account recovery and abuse protection.

## Recommended implementation approach

Use a maintained authentication framework that supports:
- PostgreSQL/Neon persistence;
- email/password with verified-email enforcement;
- Google OAuth as an optional provider;
- secure, HTTP-only, same-site cookies and session rotation;
- server-side session lookup in Next.js route handlers and server components;
- account linking protections and rate limiting.

The exact library and database adapter must be verified against the current Next.js runtime and Neon driver before adding dependencies. Do not select an adapter based only on package-name similarity.

## Configuration required (never commit values)

Before enabling member sign-in, provision:
- a high-entropy application auth secret;
- the production canonical site URL;
- SMTP credentials or another supported transactional email provider for verification and password reset;
- Google OAuth client ID and client secret, with exact production callback URL;
- local development callback URLs kept separate from production.

Google sign-in can remain disabled until its credentials are configured. Email/password must not be considered production-ready until verification and password-reset delivery are tested.

## Data and privacy requirements

- Keep member accounts distinct from public scientist profiles.
- Do not expose private contact email through public directory queries.
- Do not silently link accounts solely because email strings match unless the provider has verified ownership and the linking flow is safe.
- Support account deletion, session revocation, blocking, reporting and data export.
- Apply server-side authorization to every conversation and meeting operation.
- Keep editorial accounts and roles separate from member accounts.

## Acceptance tests before release

1. Unverified email cannot start private conversations or join restricted rooms.
2. A user cannot read another user's profile email, messages, or meeting tokens.
3. Session cookies are HTTP-only, secure in production, and same-site.
4. Password reset and email verification tokens are single-use, time-limited, and stored safely.
5. OAuth callback and account-linking flows reject invalid state and unsafe redirects.
6. Rate limits cover sign-up, login, reset, verification resend, and message sending.
7. Account deletion/revocation invalidates existing sessions.
8. Tests cover anonymous, unauthorized, blocked, deleted, and verified accounts.

## Release boundary

This repository change is planning only. No account registration, login, chat, voice call, or video call is live as a result of this document. The next code change should implement and test the selected authentication stack before messaging tables or APIs are enabled.

## Provider evaluation — 15 December 2026

The Neon project `pcell` is hosted in AWS `us-east-2`, which is within Managed Neon Auth's supported AWS regions. The project currently has no IP Allow list and no Private Networking setting enabled. This makes Managed Better Auth a viable candidate and avoids adding a separate identity vendor.

A Managed Better Auth integration was provisioned on the isolated Neon `pcell-preview` branch only (branch ID `br-super-bread-bdaq0jih`). Its email/password method is enabled, sign-up requires email verification by OTP, and password reset revokes sessions. The preview branch uses Neon's shared SMTP sender and shared Google OAuth credentials for pre-production testing only. No production auth integration was provisioned and no production users or schema were changed.

### Compatibility gate

The current application uses Next.js 15.1.0. The current `@neon/auth/next/server` integration documents an optional Next.js peer requirement of Next.js 16 or newer. Do not install that integration into this app while it remains on Next.js 15. The safe next step is a separate, tested Next.js 16 compatibility upgrade (including middleware-to-proxy review) before adopting the managed Next.js integration, OR a separately validated self-managed Better Auth implementation compatible with the existing Next.js 15 runtime. Do not silently mix the two integration paths.

### Production release requirements

- Configure a production Neon Auth integration only after the Next.js compatibility decision and user approval.
- Production email delivery requires a custom SMTP provider; Neon's shared sender is for development/pre-production, not production.
- Google OAuth shared credentials are pre-production only; production Google sign-in requires the project's own OAuth client ID and secret.
- Add exact production and preview origins to trusted origins; disable localhost for production.
- Never commit auth URLs, cookie secrets, SMTP credentials, OAuth secrets, or tokens. Configure secrets directly in Neon/Vercel settings.
- Test sign-up, OTP verification, sign-in, sign-out, session restoration, wrong-password errors, password reset, and protected server-side API access before release.
