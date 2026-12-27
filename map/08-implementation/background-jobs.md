---
status: in-progress
stack: [pg_cron]
guidance: 1
---

## Decision

Jobs and where they are registered:

- pg_cron, created in migration 044: `expire-stale-reservations` (every minute), `reconcile-credit-accounts` (03:17), `prune-audit-events` (03:41).
- Supabase dashboard cron, not in the repo: `purge-deleted-accounts` (Edge Function). It needs the `x-cron-secret` header, fails closed when the secret is missing, and claims rows with `FOR UPDATE SKIP LOCKED`.
- GitHub Actions: `supabase-keepalive` pings production every 3 days.

## Tasks

- List what production really runs (`select * from cron.job`) and the dashboard schedules, then compare against this list. `cleanup-onboarding-scratch` has no schedule anywhere in the repo: confirm whether it runs.
- Put the purge schedule in a migration, or at least in the runbook with its exact cadence.
- Run each job twice by hand and confirm it has the effect of once.

## Evidence

- supabase/migrations/20260829090000_044_credits_v2.sql:441-455
- supabase/functions/purge-deleted-accounts/index.ts:150-165; .github/workflows/supabase-keepalive.yml
