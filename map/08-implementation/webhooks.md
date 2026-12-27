---
status: in-progress
guidance: 1
---

## Decision

There is one incoming webhook, `stripe-webhook`, which checks the Stripe signature over the raw body (`req.text()`). Nothing else receives webhooks.

## Tasks

- Make it reachable: it is currently refused at the gateway (see payments).
- Store event ids so a duplicate runs once.
- Return non-2xx when a write fails, so Stripe retries.
- Send handler failures to error tracking (there is none); document replay through the Stripe dashboard.

## Evidence

- supabase/functions/stripe-webhook/index.ts:10-24 (signature), :28-160 (no event-id store, write errors ignored)
