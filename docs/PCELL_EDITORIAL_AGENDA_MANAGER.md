# PCELL Editorial Agenda Manager

This increment adds an authenticated editorial workflow for conference sessions.

## Access control
- The page is under `/[lang]/editorial/...` and is protected by the existing editorial Basic Auth proxy.
- The API is under `/api/editorial/...`, so the same proxy validates credentials and injects trusted role headers.
- Both API reads and writes require the `admin` role.
- Mutations require a same-origin request and enforce payload size limits.
- User-supplied meeting, recording and slide links must use HTTPS.
- New sessions are always inserted as `draft`; publishing is a separate explicit action.

## Workflow
1. Open `/[lang]/editorial/events/{eventId}/agenda` while signed in to the editorial studio.
2. Add the title, session type, time range, timezone, speaker, track and optional HTTPS resources.
3. Save as draft.
4. Review the agenda item and publish it when ready.
5. Mark sessions live or completed as appropriate; cancel or delete when necessary.

## Scope
This manager writes only to `pcell_event_sessions`. Public rendering remains limited to `published`, `live`, and `completed` statuses. It does not host video calls or expose a public session-write endpoint.
