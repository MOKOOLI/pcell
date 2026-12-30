# BioAIFlow shared sign-in for PCELL

PCELL offers a first-party sign-in path through BioAIFlow. The user is redirected to the bilingual BioAIFlow login page and may choose the central account's enabled method: email/password, Google, or ORCID (for an ORCID iD already linked to a verified BioAIFlow account).

The browser flow uses a two-minute authorization code, PKCE S256, state and nonce. PCELL exchanges the code server-to-server using its confidential client secret. The central ID token is HS256-signed, audience-bound to `pcell-web`, includes the nonce, and expires after five minutes. PCELL verifies it and creates a separate eight-hour HttpOnly session cookie. BioAIFlow bearer and refresh tokens are never sent to PCELL or placed in URLs.

## Required Vercel server-only variables

```dotenv
BIOAIFLOW_SSO_API_URL=https://primer-ai.onrender.com
BIOAIFLOW_SSO_SITE_URL=https://www.bioaiflow.ir
BIOAIFLOW_SSO_ISSUER=https://primer-ai.onrender.com
BIOAIFLOW_SSO_CLIENT_ID=pcell-web
BIOAIFLOW_SSO_CLIENT_SECRET=
BIOAIFLOW_SSO_TOKEN_SECRET=
PCELL_SSO_COOKIE_SECRET=
```

The client secret and token signing secret must match the Render values configured for the BioAIFlow broker. The PCELL cookie secret must be a separate high-entropy secret. Never expose these values through `NEXT_PUBLIC_*` variables.

## Callback registration

Register this exact callback in the BioAIFlow broker configuration and use the same value in Vercel:

`https://gcelltherapy.ir/api/auth/sso/callback`

## Existing accounts

The SSO session uses a distinct local subject namespace (`sso:<BioAIFlow user id>`). It does not silently merge an existing Neon Auth account just because the email addresses match. Existing local Neon Auth accounts remain supported; an explicit account-linking/migration flow is needed before combining their stored profiles, messages, or collaborations.

## Logout and expiry

PCELL's SSO session expires after eight hours and is cleared by the member sign-out action. The central BioAIFlow session remains independent. Signing out of PCELL does not revoke or sign out the BioAIFlow account.
