---
status: in-progress
guidance: 2
---

## Decision

The API is PostgREST under RLS plus the Edge Functions. Functions validate their JSON by hand; there is no schema library server-side.

## Tasks

- Stop returning internal errors. stripe-checkout/portal return a raw `error.message` with **400** for every failure, auth and Stripe errors included. stripe-webhook echoes `err.message`.
- Test two accounts against every Edge Function. Today cross-account coverage exists in SQL only (supabase/tests/021_cross_account_holes.test.sql).
- Confirm sign-in and reset return 429 when repeated. That depends on Supabase Auth's built-in limits, and is untested here.
- Restrict `successUrl` / `cancelUrl` in stripe-checkout to the app's origin. Today the client supplies them.

## Evidence

- supabase/functions/stripe-checkout/index.ts:88-93, anthropic-proxy/index.ts:66-85
