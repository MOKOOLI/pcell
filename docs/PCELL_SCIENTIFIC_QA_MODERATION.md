# PCELL Scientific Q&A Moderation

## Scope
- Admin-only editorial queue for questions submitted through published PCELL events.
- Questions can be approved for public display, answered with an editorial response, or rejected.
- Public event pages continue to show only questions with status `approved` or `answered`.
- Public submission remains rate-limited by the existing event question endpoint.

## Access and safety
- Both page and API are protected by the existing editorial proxy.
- API reads and writes require the trusted `admin` role header.
- Mutations require same-origin requests and bounded payloads.
- Answers are plain text and limited to 5,000 characters.
- No direct messages or unmoderated public chat are introduced.

## Use
Open `/[lang]/editorial/scientific-qa` while signed in to the PCELL Editorial Studio. Review pending questions, approve them, answer them, or reject them. The public Q&A view displays only approved/answered items.
