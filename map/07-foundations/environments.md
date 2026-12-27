---
status: in-progress
guidance: 1
---

## Decision

One Supabase project, `ciojgoozobzbeglwdxcz` (eu-central-1), backs everything that runs: demo.brandingos.ai, demo-b, demo-25t.pages.dev, Cloudflare preview builds and default local dev. It holds the early-access waitlist (real people's emails) but no outside product users yet (user, 2026-12-22). The only separate database is the local `supabase start` stack used by CI and the SQL tests.

## Tasks

- Give preview and dev builds a non-production database, or record that sharing one is deliberate. Today every Pages build and every fresh clone point at production by default.
- Remove the hardcoded production project id/URL: src/integrations/supabase/client.ts, landingpage/src/lib/supabase.ts, landingpage-v2/src/lib/supabase.ts, evals/image/transport.ts, scripts/image-ab.mjs, .github/workflows/supabase-keepalive.yml.

## Evidence

- `grep -rl ciojgoozobzbeglwdxcz` → the six files above
- CLAUDE.md "Demo environment" (Supabase URL hardcoded, no Pages env vars)
- The tests use local Postgres (scripts/db-test.mjs refuses a non-running local container)
