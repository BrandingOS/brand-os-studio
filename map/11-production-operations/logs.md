---
status: not-started
guidance: 2
---

## Decision

Logs are whatever Supabase (Postgres, Auth, Edge Functions) and Cloudflare Pages keep by default; nothing structured, nothing retained or searchable by user.

## Tasks

- Decide log retention and where to search them; add a request/user id to Edge Function logs.
- Check a day of function logs for secrets and emails.
- Confirm a failed sign-in and a denied request each show up with who tried.

