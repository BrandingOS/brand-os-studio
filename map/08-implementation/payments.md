---
status: in-progress
stack: [Stripe]
guidance: 4
---

## Decision

Stripe subscriptions (`pro`, `agency`) are **scaffolded but not live**. Three Edge Functions were written in Phase 3 (b27a9ab6, 2026-04-12) and are deployed; `/settings/plans` calls them through `src/shared/services/billing.ts`. Access is granted from the webhook, never from the redirect, by writing `subscriptions.plan`. That part of the design is right.

Why it cannot work today:

- The deployed `stripe-webhook` has gateway JWT verification on. A POST with a Stripe-style signature and no `Authorization` header gets `401 UNAUTHORIZED_NO_AUTH_HEADER`, so no Stripe event can reach the handler. `supabase/config.toml` holds only `project_id`, with no `verify_jwt = false`.
- It calls the synchronous `stripe.webhooks.constructEvent` on the Deno build of stripe@14. That build only supports `constructEventAsync`, so the sync call is expected to throw on every event (not yet run to prove it).

## Tasks

- Ask Hamza: is charging in scope now (defer · Stripe test mode · live)? Nedal does not own this decision (2026-12-22).

- Deploy `stripe-webhook` with `--no-verify-jwt`, or set `[functions.stripe-webhook] verify_jwt = false`.
- Switch to `await constructEventAsync`.
- Record each event id and skip one already seen. There is no dedupe; `checkout.session.completed` upserts, which is only partly idempotent.
- Check every Supabase write result. All are `await`ed with the error ignored, so a failed write still answers 200 and Stripe stops retrying.
- Handle `charge.refunded`, `charge.dispute.*` and `customer.subscription.paused`. Today a refund leaves access in place.
- Verify a real event with the live secret in production. Whether `STRIPE_*` secrets are set is unknown; there was no access to `supabase secrets list` (403).
- Confirm with the user: is charging money in scope now, and on which Stripe account (test or live)?

## Evidence

- supabase/functions/stripe-{checkout,portal,webhook}/index.ts; src/pages/settings/plans.tsx
- `curl -X POST -H "stripe-signature: t=1,v1=x" …/functions/v1/stripe-webhook` → 401 Missing authorization header (2026-12-22)
- supabase/migrations/20260412200000_003_subscriptions_billing.sql; 043_entitlements.sql
