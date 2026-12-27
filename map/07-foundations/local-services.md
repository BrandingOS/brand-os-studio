---
status: in-progress
stack: [Supabase CLI, Docker]
guidance: 1
---

## Decision

`supabase start` builds a local Postgres, API and storage from `supabase/migrations/`. `npm run seed:demo` seeds three demo users into that local database only, and refuses any other host. `npm run test:db` runs the SQL suites against it.

## Tasks

- Add a `supabase/seed.sql`, or wire `seed:demo` into the reset, so a fresh clone gets seeded data in one step.
- Point the app at the local stack by default (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`). Without them it talks to production; see environments.
- Edge Functions are excluded from the CI stack (`-x edge-runtime`). Document `supabase functions serve` for local work.

## Evidence

- scripts/seed-demo.mjs (loopback guard), scripts/db-test.mjs, scripts/rehearse-rollback.mjs (local-only)
- .github/workflows/ci.yml `db` job
