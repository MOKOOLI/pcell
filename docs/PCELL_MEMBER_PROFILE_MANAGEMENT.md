# PCELL Member Scientist Profile Management

## Scope
- Verified members can read and edit only the scientist profile linked to their own Neon Auth user ID.
- The edit API scopes every read and update by the authenticated `auth_user_id`; client-supplied profile IDs are not accepted.
- Contact email, `auth_user_id`, visibility, and verification status are not editable through this feature.
- Profile editing requires `verification_status='verified'`; pending submissions must complete editorial review first.
- Profile links and publication links must be HTTPS. Lists and text fields have explicit bounds.
- API mutations require a same-origin request and a verified member session.
- The profile link action now only links an already editorially verified profile when the signed-in, email-verified account email matches the profile contact email. This prevents a pending public submission from being claimed before review.

## Routes
- `GET /api/connect/scientist-profile`
- `PATCH /api/connect/scientist-profile`
- `/[lang]/connect/profile`

## Rollout
- This is a draft PR stacked on the structured profile PR.
- No migration is added by this PR; the `auth_user_id` column is introduced by the preceding private scientific messaging migration.
- No production schema changes, merge, or deployment are performed here.
