# PCELL Personalized Collaboration Matching

## Overview
- The public collaboration board remains available to everyone.
- When a signed-in member has an editorially verified scientist profile linked to their account, the board optionally loads that member's own profile through the authenticated profile endpoint.
- Recommendations are ranked using exact case-insensitive phrase matches between profile expertise, laboratory skills and collaboration interests and opportunity titles, summaries, research areas and requested skills.
- Up to four matching opportunities are highlighted in a separate section.
- No profile fields are sent to a third-party service; matching runs in the browser using the member's own profile response and the public opportunity list.

## Privacy and limitations
- The profile endpoint already requires a verified member session and returns only the current member's linked profile.
- If the member is signed out, has no linked verified profile, or the profile endpoint is unavailable, the public board continues normally without recommendations.
- This is transparent keyword/phrase matching, not an AI ranking or a guarantee of scientific relevance.
- No database migration or production data change is required.
- This change is a draft PR stacked on the member profile management work; no merge or deployment is performed.
