---
status: in-progress
key: true
stack: [PostgreSQL, Supabase]
guidance: 2
---

## Decision

The database is Postgres on Supabase, with RLS as the security boundary. Access goes through capabilities (038/039), with workspaces → brands tenancy, entitlements (043), credits with reservations (044), and an append-only audit log (042). SQL policy suites in `supabase/tests/*.test.sql` run in CI.

## Tasks

- Diff a fresh database against production (see 07-foundations/migrations).
- Get the CI SQL suites passing. They failed on the last `main` run.
- Check index use on realistic data. `scripts/perf-access.mjs` exists, but no result is recorded.
- Prove parallel writes to one row come out correct, beyond credit holds (`credit_reservations`, "one hold per ref" e2ba6c1d) and the `FOR UPDATE SKIP LOCKED` account purge.

## Evidence

- supabase/migrations/ (001–046), supabase/tests/ (021 cross-account, 025, 029, 030, 035, 040, 043, 045 …)
- da44324c "039 RLS rewritten on capabilities"; 9264601b "042 audit events"
