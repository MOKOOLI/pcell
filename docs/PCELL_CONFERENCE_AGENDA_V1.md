# PCELL Scientific Conference Agenda v1

## Scope

This increment adds a structured agenda for PCELL community events. Each event can contain multiple sessions, tracks, speakers, moderators, room labels, start/end times, and links to a meeting room, recording, or slides.

The public events page renders only sessions whose status is `published`, `live`, or `completed`. Draft and cancelled sessions remain hidden from the public agenda.

## Video and meeting boundary

PCELL does not host or relay audio/video in this increment. `meeting_url` is an HTTPS link to an organizer-controlled room (for example Zoom, Google Meet, or Microsoft Teams). Native conferencing requires a separately selected provider/SFU, access-control design, moderation policy, and operational review.

## Migration

Apply `db/migrations/20261216_04_pcell_conference_agenda_v1.sql` after the event community and scientist profile migrations. It is additive and creates `pcell_event_sessions`.

This migration is not automatically applied by the application and must be reviewed before production execution.

## Session publishing workflow

1. Create or approve the parent event in `pcell_events`.
2. Add each agenda item to `pcell_event_sessions` with its event ID, title, type, start/end timestamps and timezone.
3. Add speaker/moderator details and track/room labels where available.
4. Set `status='published'` only after the organizer confirms the schedule.
5. Add HTTPS meeting, recording, and slide URLs only after checking that the destination belongs to the organizer or an authorized provider.
6. Set a session to `live` while it is running and `completed` after it ends. Use `cancelled` for withdrawn sessions.

## Example insert

```sql
INSERT INTO pcell_event_sessions (
  event_id, title, session_type, track_name, starts_at, ends_at, timezone,
  speaker_name, speaker_institution, room_name, meeting_url, status
) VALUES (
  123, 'Advances in engineered cell therapies', 'keynote', 'Clinical translation',
  '2027-03-10 09:00:00+00', '2027-03-10 09:40:00+00', 'UTC',
  'Speaker name', 'Institution', 'Main Hall', 'https://meeting.example.org/room',
  'published'
);
```

Replace the example event ID, speaker details, timestamps and meeting URL with verified values. The example URL is illustrative and must not be used as a real meeting destination.

## Known limitations

- Session creation and moderation are currently managed by trusted editorial/database operators; there is no public session-editor form.
- This increment does not create meeting accounts, passwords, attendance analytics, live chat, or in-browser audio/video.
- The existing event Q&A and registration controls remain separate from per-session scheduling.
- Session times are rendered in each session's declared IANA timezone; use valid timezone identifiers such as `Europe/Berlin` or `Asia/Tehran`.
