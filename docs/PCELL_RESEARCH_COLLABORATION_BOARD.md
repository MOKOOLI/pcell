# PCELL Research Collaboration Board v1

## Scope
A bilingual public directory of research and industry collaboration opportunities for the cell and gene therapy community.

## Member workflow
- A verified PCELL member can submit an opportunity only after linking a public, editorially verified scientist profile to their account.
- New opportunities are stored as `pending_review` and are not visible publicly.
- Editorial users review submissions through `GET /api/editorial/collaborations?status=pending_review`.
- Editorial users can publish, reject, pause or close an opportunity through `PATCH /api/editorial/collaborations`.
- Any verified member can apply to a published opportunity with a 30–3,000 character introduction.
- Applicants cannot apply to their own opportunities; duplicate applications are prevented by a database unique constraint.
- Opportunity owners can view their incoming applications and accept or decline them, optionally adding a response.

## Routes
- `/[lang]/collaborations`: public opportunity board and submission form.
- `/[lang]/connect/collaborations`: authenticated opportunity and application management.
- `/api/collaborations`: public listing, member submission, application and owner decision API.
- `/api/editorial/collaborations`: protected editorial review API.

## Privacy and abuse controls
- Public listing returns only published opportunities associated with verified public scientist profiles.
- Applicant messages and applicant identity are not included in public listing responses.
- Application reads are restricted to the opportunity owner.
- Member writes require verified email authentication and same-origin requests.
- Opportunity and application submissions have per-member hourly rate limits.
- Payloads and text fields have explicit size bounds.
- New opportunities require editorial approval before public display.

## Database
Migration: `db/migrations/20261216_06_pcell_collaboration_board.sql`.

The migration is additive and is not applied automatically to production. Apply it only after review and after the dependent event/community and member-auth migrations are deployed in sequence.

## Limitations
- No payment, contracts, grant disbursement, file exchange or automated email notifications.
- Applications are internal to PCELL; owners may use the private messaging feature separately for follow-up.
- Editorial API uses the existing PCELL editorial-role gate.
