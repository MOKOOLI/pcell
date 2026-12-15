# PCELL Structured Scientist Profiles

## Added fields
This additive schema extension adds optional researcher ID, laboratory skills, career history, publication links and collaboration interests to `pcell_scientist_profiles`.

## Privacy and moderation
- New submissions continue to be created as private and pending review.
- Public directory queries return only profiles with both `visibility='public'` and `verification_status='verified'`.
- Contact email is not selected for public display.
- Researcher-provided lists are bounded by item count and per-item length.
- Publication links must use HTTPS and are displayed as external links.
- The profile owner supplies the content; PCELL does not claim that self-reported skills, appointments or publications are independently verified.

## Search and display
The public directory displays skills, career entries, publication links and collaboration interests where supplied. Search also matches researcher ID, skills, career history and collaboration interests. Existing profiles remain valid because all added fields have safe empty defaults.

## Migration and rollout
Migration: `20261216_08_pcell_structured_scientist_profiles.sql`.
The migration is additive and is included in this draft PR only. It has not been applied to Production. No merge or deployment is performed here.
