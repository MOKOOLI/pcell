# PCELL Scientific Connect — implementation foundation

Status: architecture proposal only. This document does not claim that chat, audio, or video calling is live.

## Product goal

Provide a trusted, bilingual scientific collaboration layer for the cell- and gene-therapy community:
- verified researcher profiles and discovery;
- one-to-one and group messaging;
- event-linked discussion rooms;
- audio/video meetings, screen sharing, and meeting moderation;
- safe sharing of research links and approved files.

## Current repository and platform constraints

- The application is Next.js 15 with Neon Postgres and is deployed on Vercel.
- The existing event-community work provides event registration, moderated Q&A, and public/verified scientist-profile foundations.
- The current application does not yet have a general member sign-in/session system. Editorial Basic Auth is not a substitute for member identity.
- Vercel serverless functions should not be treated as a persistent WebSocket server.
- Neon Postgres can persist messages and memberships, but database persistence alone does not provide live delivery.
- A video meeting requires a media server/SFU or a hosted meeting provider; WebRTC in the browser alone is not sufficient for reliable multi-party rooms.

## Safe delivery sequence

### Gate 0 — member identity and authorization (blocking prerequisite)
1. Select and implement a supported member-authentication system.
2. Require verified member identity before private messaging or joining member-only rooms.
3. Enforce server-side authorization for every conversation, message, attachment, and meeting.
4. Add account deletion, blocking, reporting, rate limits, and audit events.
5. Keep editorial roles separate from ordinary member roles.

No private chat endpoint should be released before this gate is complete.

### Phase 1 — persistent messaging
- Direct conversations and small group conversations.
- Conversation membership and per-user read state.
- Text messages, timestamps, pagination, unread counts.
- Block/report controls, rate limits, input validation, and safe link handling.
- Initial delivery can use short polling against authenticated API routes; realtime transport can be added once a suitable service is selected.

Proposed tables (final schema must follow the chosen auth user ID type):
- `pcell_conversations`
- `pcell_conversation_members`
- `pcell_messages`
- `pcell_message_reports`
- `pcell_user_blocks`

### Phase 2 — event and research rooms
- Event-specific rooms linked to `pcell_events`.
- Moderated Q&A remains public only after approval.
- Private attendee discussions require an authenticated registration/member relationship.
- Research-topic rooms with owner/moderator roles.

### Phase 3 — audio/video
- Integrate a hosted meeting provider for the first pilot, or deploy a dedicated LiveKit/Jitsi media service when budget and operations allow.
- Issue short-lived, room-scoped meeting tokens server-side; never expose provider API secrets in browser code.
- Add waiting room, host controls, mute/remove participant, screen sharing, and meeting access checks.
- Do not advertise in-platform calling until real devices, browsers, and multi-participant flows have passed end-to-end tests.

## Decisions required before production implementation

1. Member authentication: use a managed auth provider with supported production configuration, or implement a self-managed member auth system with verified email and password reset.
2. Realtime transport: begin with authenticated polling, or provision a managed realtime provider / self-hosted service.
3. Meetings: pilot with external Zoom/Meet/Teams links, or provision a dedicated Jitsi/LiveKit server.
4. File attachments: define storage, file-size/type limits, malware scanning, retention, and private access before enabling uploads.

## Release acceptance criteria

- Anonymous users cannot read private conversations or enumerate member data.
- A member can only read/write conversations they belong to.
- Blocking and reporting work server-side.
- Messages are paginated and rate-limited.
- Meeting tokens are short-lived and room-scoped.
- No secret is exposed to client bundles or logs.
- Persian/English UI is keyboard-accessible and responsive.
- Unit, integration, and end-to-end tests cover unauthorized access and abuse cases.

## Current truthful status

The event/community foundation is under review in PR #78. The event schema has been applied to the production database, but the application changes are not live until merged and deployed. Native PCELL messaging and native audio/video are not implemented yet.
