# PCELL editorial access control

## Protected surfaces

The Next.js request gate protects both language routes under `/fa/editorial` and `/en/editorial`, plus every API under `/api/editorial`. Public event submissions at `/api/events/submissions` remain public and are not covered by this gate.

The gate uses HTTP Basic authentication over HTTPS and the existing `lib/editorial-auth.mjs` account resolver. The browser's native credential prompt is used; credentials are not stored in application local storage. The gate overwrites client-supplied editorial actor/role headers with values derived from the authenticated account. API handlers can therefore keep their existing role checks, but those headers are trusted only after the middleware runs.

## Required Vercel environment configuration

Set this variable in Vercel **Production** and any Preview environment where editorial access is required:

`PCELL_EDITORIAL_ACCOUNTS`

Value format (replace all example values; never commit real credentials):

```json
[
  { "username": "editor-account", "password": "REPLACE_WITH_A_LONG_RANDOM_PASSWORD", "role": "editor" },
  { "username": "admin-account", "password": "REPLACE_WITH_A_DIFFERENT_LONG_RANDOM_PASSWORD", "role": "admin" }
]
```

Passwords must be at least 16 characters. Use unique high-entropy passwords and assign the minimum required role. Editors can use the general story review queue; administrative APIs require the `admin` role. Keep the value in Vercel's encrypted environment-variable store, never in GitHub source, issues, screenshots or chat.

A legacy single-admin configuration remains supported through `PCELL_EDITORIAL_USER` and `PCELL_EDITORIAL_PASS`; the JSON account list is preferred because it supports separate editor and admin roles.

If the account configuration is missing or malformed, editorial pages and APIs fail closed with HTTP 503. If credentials are missing or invalid, they return HTTP 401 with a Basic authentication challenge. Do not expose the editorial routes publicly while configuration is absent.

## Operational safeguards

- Use the canonical HTTPS production domain; never use Basic authentication over plain HTTP.
- Rotate credentials immediately when an editor leaves.
- Keep editor and admin accounts separate; reserve admin for event publication, scientist verification, collaboration moderation and agenda management.
- Do not use these editorial accounts for public member sign-in. Member identity remains a separate authentication system.
- Add edge rate limiting / bot protection to editorial login requests in the hosting platform.
- Test unauthenticated, editor, admin, invalid-config and forged-header cases before enabling the studio.
