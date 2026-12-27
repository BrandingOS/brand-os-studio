---
status: in-progress
guidance: 1
---

## Decision

Partial: AI is metered in credits (1 credit = USD 0.01); Auto routes to Nano Banana Pro at 14 credits per image; the critic costs about $0.004 per batch; free plan gets a 500-credit signup grant. No cost per user written.

## Tasks

- Write the cost per active user: Supabase, Cloudflare Pages, Anthropic, image vendors, Resend.
- Note each metered provider's free-tier limit and next price.
- Confirm commercial use is allowed for each key dependency (image models, Flaticon UICONS, fonts).

## Evidence

- docs/access-architecture/04-credits-entitlements-limits.md
- supabase/migrations/20260829080000_043_entitlements.sql
