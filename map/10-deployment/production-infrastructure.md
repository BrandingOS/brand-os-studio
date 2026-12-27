---
status: in-progress
guidance: 2
---

## Decision

Production is Cloudflare Pages (`demo`) + one Supabase project `ciojgoozobzbeglwdxcz` (brandos-prod, eu-central-1 Frankfurt), apparently on the free tier.

## Tasks

- Confirm with the user: the Supabase plan (the keep-alive workflow exists because the free tier pauses; the previous project was lost to a 90-day pause) and which account/org owns the Supabase and Cloudflare projects.
- Production shares its database with local dev and tests: the client defaults to the production project when `VITE_SUPABASE_URL` is unset, and there is no staging project. Add a non-production Supabase project.
- Record the DB connection limit and peak connections.

## Evidence

- src/integrations/supabase/client.ts header (region, migration from iyrqpsrnjoglrxhpzjgq)
- .github/workflows/supabase-keepalive.yml (free-tier pause rationale)
- Fails: production shares nothing with other environments. Checked: client.ts fallback; `demo-b` builds the same branch against the same DB.
