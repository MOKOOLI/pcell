# PCELL member authentication — preview rollout

## Implementation in this branch

- Upgrades the app from Next.js 15 to Next.js 16.5.1 and React 19.2 so the current Neon Auth Next.js integration is supported.
- Moves the existing request gate from `middleware.ts` to the Next.js 16 `proxy.ts` convention without changing editorial Basic Auth behavior.
- Adds the Neon Auth server handler at `/api/auth/[...path]`, a browser client, bilingual `/[lang]/auth` sign-in/sign-up UI, and a server-guarded `/[lang]/connect` account page.
- Email/password is the default. Sign-up requires email OTP verification. Google sign-in is hidden unless `NEXT_PUBLIC_PCELL_GOOGLE_AUTH_ENABLED=true`.
- The current account page is an authentication foundation only; private chat, member directory access, and voice/video are not included yet.

## Neon preview environment already prepared

Managed Better Auth is provisioned on the isolated Neon `pcell-preview` branch, not Production. Settings:
- Email/password enabled.
- New accounts require email OTP verification.
- Session revocation after password reset enabled.
- Shared Neon SMTP and shared Google credentials are used for pre-production testing only.
- Preview Auth URL is branch-specific and must be copied into Vercel Preview environment settings; do not hardcode it in the repository.

## Vercel environment configuration

For the PCELL Preview environment, add:
- `NEON_AUTH_BASE_URL`: the Auth base URL shown in Neon for the `pcell-preview` branch.
- `NEON_AUTH_COOKIE_SECRET`: a newly generated random secret of at least 32 characters. Keep it private; do not paste it into GitHub or this chat.
- `NEXT_PUBLIC_PCELL_GOOGLE_AUTH_ENABLED=false` initially. Google is optional and should remain hidden until callback URLs and production OAuth credentials are verified.

The cookie secret is required at build time as well as runtime. Configure it before triggering a Preview build.

For Production, do not copy the Preview Auth URL. Production Neon Auth has not been provisioned. Do not enable member auth in Production until the Production branch has its own Auth integration, trusted origins, custom SMTP, and a separately generated cookie secret.

## Production prerequisites

- Custom SMTP is required for production email delivery; Neon's shared SMTP sender is for development/pre-production.
- Production Google OAuth requires the project's own OAuth client ID and secret; shared Neon Google credentials are only for development/pre-production.
- Add the exact Vercel preview and production origins to Neon Auth trusted origins.
- Disable localhost for Production.
- Keep the editorial Basic Auth system separate from member identity.

## Validation checklist

1. Install dependencies and run `npm run build`.
2. Run `npm run test:security`.
3. With the preview environment configured, create an account and confirm OTP delivery.
4. Verify an unverified account cannot establish an authenticated session.
5. Sign in, reload `/[lang]/connect`, and confirm the session persists.
6. Verify wrong-password errors are clear and sign-out invalidates the session.
7. Test direct unauthenticated access to `/[lang]/connect` and protected API routes.
8. Test both Persian and English routes and mobile layout.

## Current release boundary

This branch is not merged or deployed. Preview Auth infrastructure is prepared, but the UI cannot authenticate until its Vercel Preview environment variables are set and a successful deployment is available. Production Auth and Production UI remain off.
