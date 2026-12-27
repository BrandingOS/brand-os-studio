---
status: in-progress
guidance: 1
---

## Decision

Free $0 · Pro $19/mo · Agency $49/mo. Limits live in `plan_entitlements` and are enforced in the database by `check_limit()` triggers; Stripe price ids come from `STRIPE_PRICE_PRO` / `STRIPE_PRICE_AGENCY`. ==The plans page copy disagrees with the database==: it promises Free 1 brand and Pro 5, while entitlements grant 2 and 10.

## Tasks

- Ask Hamza: is charging in scope now (defer · Stripe test mode · live)? Nedal does not own this decision (2026-12-22).

- Confirm with the user: the prices and limits.
- Make the plans page read `plan_entitlements` instead of hard-coded copy; delete the unused `src/components/sections/Pricing.tsx`.
- Write refund, cancel and plan-change rules and send them to payments and the legal pages.
- Check the lowest paid price is above the cost to serve, fees included.

## Evidence

- src/pages/settings/plans.tsx (PLANS), src/components/sections/Pricing.tsx (no importers)
- supabase/migrations/20260829080000_043_entitlements.sql, supabase/functions/check-plan-limit/index.ts
- Holds: Every plan limit names the part of the code that enforces it. Checked: 043 `check_limit()` and its triggers; check-plan-limit maps each action to a key.
