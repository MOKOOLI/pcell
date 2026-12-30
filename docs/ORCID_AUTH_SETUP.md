# ORCID sign-in and account linking

PCELL links an authenticated, email-verified member account to an ORCID record using ORCID's server-side OAuth authorization-code flow. The requested scope is only `/authenticate`. The callback verifies a short-lived, HttpOnly state cookie, exchanges the code on the server, validates the returned ORCID iD, and stores only the ORCID iD and display name. Provider tokens are not persisted.

## Required production environment

# ORCID OAuth (Public API; request only /authenticate)
ORCID_CLIENT_ID=
ORCID_CLIENT_SECRET=
ORCID_REDIRECT_URI=https://gcelltherapy.ir/api/auth/orcid/callback
# Optional for sandbox testing only: https://sandbox.orcid.org
ORCID_AUTH_BASE_URL=https://orcid.org


Apply migration `20261230_01_pcell_member_orcid_identity.sql` to the production Neon database before enabling the button. Register the exact callback URI with ORCID. Never expose ORCID_CLIENT_SECRET to browser variables.

The current route is an authenticated account-linking flow, not a standalone login: Neon Auth does not issue a session from an arbitrary ORCID OAuth callback. A true cross-site SSO broker requires a shared issuer and signing keys, plus a separately reviewed token exchange. Do not claim SSO until that broker is deployed.
