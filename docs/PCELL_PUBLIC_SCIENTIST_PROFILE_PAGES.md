# PCELL Public Scientist Profile Pages

## Overview
- Each public, editorially verified scientist profile has a dedicated bilingual route at `/[lang]/scientists/[slug]`.
- Existing `public_slug` values are preferred; profiles without a slug use their numeric profile ID as a stable fallback.
- Directory cards link to the dedicated profile page.
- Pages include profile expertise, lab skills, career history, publication links, collaboration interests and professional links.
- A member message action is shown only when the profile is linked to a member account.

## Search visibility and privacy
- Server-rendered page content and per-profile metadata are available to search crawlers.
- Metadata includes the scientist's public name and a short biography description.
- Database queries require both `visibility='public'` and `verification_status='verified'`.
- Contact email, auth user ID and private profile fields are never selected for the public page.
- The XML sitemap now includes all public, editorially verified scientist profile URLs (up to 5,000 profiles) in both languages, with each profile's update timestamp.
- If the database is unavailable, the sitemap safely falls back to the static route list.
- This is a draft PR stacked on the personalized collaboration matching work.
