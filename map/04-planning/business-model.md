---
status: in-progress
guidance: 1
---

## Decision

Subscription per workspace (Free · Pro · Agency) through Stripe, plus AI credits (1 credit = USD 0.01) with monthly grants per plan; the deck adds an Enterprise seat-and-brand plan.

## Tasks

- Confirm with the user: who pays (the designer, the agency, the business) and whether Stripe is live.
- Compare revenue per user with the cost to serve (see 02-discovery/business-feasibility).

## Evidence

- supabase/functions/stripe-checkout, stripe-portal, stripe-webhook
- supabase/migrations/20260412200000_003_subscriptions_billing.sql, 20260829080000_043_entitlements.sql, 20260829090000_044_credits_v2.sql
- docs/Pitch-Deck.docx slide 12
