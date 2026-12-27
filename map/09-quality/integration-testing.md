---
status: in-progress
stack: [Supabase CLI, Postgres, psql]
guidance: 1
---

## Decision

The integration layer is SQL: `supabase/tests/*.test.sql` (22 suites, two-user RLS attack cases) run against a fresh local Supabase built from the migrations, via `scripts/db-test.mjs`; CI job `db` runs it.

## Tasks

- The CI `db` job has never passed: added 2026-08-30, its only runs were cancelled or failed (Docker Hub "toomanyrequests" on 2026-10-24). Make it run green, e.g. authenticate image pulls.
- PostgREST-as-real-users tests (`supabase/tests/integration/*.test.ts`, planned in docs/access-architecture/09-test-plan.md) do not exist; Edge Functions with ids (stripe-*, ai-*, admin-invite) have no cross-user test.

## Evidence

- .github/workflows/ci.yml job `db`; scripts/db-test.mjs; supabase/tests/021_cross_account_holes.test.sql, 039_rls_attacks.test.sql
- Holds: config names no production database or live key. Checked: db-test.mjs targets the local docker container; rehearse-rollback/perf-access refuse non-loopback hosts.
- Fails: CI builds a fresh DB and runs on every PR. Checked: `gh run view 40081967707` (db job failed), triggers only on `main`.
- Fails: every endpoint taking an id has a cross-user test. Checked: no integration folder in supabase/tests.
