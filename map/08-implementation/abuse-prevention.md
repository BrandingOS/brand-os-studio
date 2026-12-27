---
status: in-progress
guidance: 1
---

## Decision

Paid and expensive calls are limited:

- AI calls are rate-limited per verified user (`_shared/rate_limit.ts`, migration 008) and charged as credits from a capped grant (043/044 closed the "500 free credits per workspace" hole).
- `scan-website` is rate-limited to 10/h and 40/day per user.
- Sign-up needs an e-mailed code.
- Community templates go through an admin approval queue.

## Tasks

- Protect sign-up with CAPTCHA (Supabase Auth supports Turnstile/hCaptcha) or rate limits. There is none today. With the 60/h mail cap, a scripted burst also blocks real users.
- Alert on bursts (sign-ups, credit burn, 429 spikes). Nothing alerts today.
- Test each limit by going past it.
- Add a way to report shared content. Public share links (041) and published identities (023) have no report or block action.

## Evidence

- supabase/functions/_shared/rate_limit.ts, anthropic-proxy/index.ts:88-94, migrations 008, 043, 044
