---
status: not-started
guidance: 2
---

## Decision

There is no error tracker: front-end errors and Edge Function failures go to the browser console and Supabase function logs only.

## Tasks

- Choose a tracker (offer the catalog entries) and add it to the SPA and the Edge Functions, tagged with release sha and user id.
- Throw a test error from the SPA and from one function; confirm both arrive readable.

## Evidence

- `grep -rE "sentry|bugsnag|rollbar|logrocket" src supabase/functions package.json` finds nothing.
