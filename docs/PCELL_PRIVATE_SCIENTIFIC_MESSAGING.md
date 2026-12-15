# PCELL Private Scientific Messaging v1

## Member identity
- Messaging requires an authenticated PCELL account with a verified email.
- A member can link a scientist profile only when the verified account email exactly matches the profile's submitted contact email (case-insensitive).
- The public directory exposes only a boolean indicating whether a profile can receive collaboration requests. It never exposes account IDs or contact emails.

## Collaboration request workflow
1. A verified member opens a verified, public scientist profile that has a linked member account.
2. The member submits a short collaboration introduction.
3. PCELL creates a pending conversation and stores the introduction as the first message.
4. The recipient reviews the request in the private inbox and accepts it.
5. Further messages are permitted only after acceptance.

## Privacy and abuse prevention
- Inbox and message reads are scoped to conversation participants.
- Conversation mutations require a same-origin request and a verified session.
- Message bodies are limited to 4,000 characters.
- A per-member hourly rate limit is enforced in Postgres.
- Members can close or block a conversation.
- No email address, authentication ID, or private message is exposed through public profile APIs.
- No third-party messaging or email provider is required.

## Database
Migration: `db/migrations/20261216_05_pcell_private_scientific_messaging.sql`.

The migration is additive and is not applied automatically to production. It must be reviewed and applied in the appropriate database environment as part of a controlled rollout.

## Routes
- `/[lang]/connect/messages`: authenticated private inbox.
- `POST /api/connect/profile-link`: link profile using verified email match.
- `/api/connect/messages`: participant-scoped inbox, request, message and conversation actions.

## Current limitations
- Messaging is text-only.
- No attachments, voice/video calls, push notifications, email notifications, or native realtime transport are included.
- The inbox refreshes on user interaction; a future increment can add polling/realtime updates after provider and infrastructure choices are reviewed.
